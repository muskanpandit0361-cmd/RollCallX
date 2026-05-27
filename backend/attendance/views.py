from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Q, Avg
from django.utils import timezone
from datetime import timedelta, datetime
import calendar

from .models import Attendance, LeaveRequest
from .serializers import (
    AttendanceSerializer,
    AttendanceCreateSerializer,
    BulkAttendanceSerializer,
    LeaveRequestSerializer,
    LeaveReviewSerializer,
)
from accounts.permissions import IsAdmin, IsTeacherOrAdmin
from accounts.models import User


class AttendanceViewSet(viewsets.ModelViewSet):
    """Full CRUD for attendance records with filtering, search, and analytics."""
    queryset = Attendance.objects.select_related('user', 'user__department', 'marked_by').all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'date', 'user', 'user__department']
    search_fields = ['user__username', 'user__first_name', 'user__last_name', 'notes']
    ordering_fields = ['date', 'created_at', 'status']
    ordering = ['-date']

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return AttendanceCreateSerializer
        return AttendanceSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsTeacherOrAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        # Students can only see their own attendance
        if user.role == 'student':
            qs = qs.filter(user=user)

        # Teachers can see their department's attendance
        elif user.role == 'teacher' and user.department:
            qs = qs.filter(user__department=user.department)

        # Date range filtering
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        month = self.request.query_params.get('month')
        year = self.request.query_params.get('year')

        if date_from:
            qs = qs.filter(date__gte=date_from)
        if date_to:
            qs = qs.filter(date__lte=date_to)
        if month and year:
            qs = qs.filter(date__month=int(month), date__year=int(year))

        return qs

    @action(detail=False, methods=['post'], permission_classes=[IsTeacherOrAdmin])
    def bulk_mark(self, request):
        """Mark attendance for multiple users at once."""
        serializer = BulkAttendanceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        date = serializer.validated_data['date']
        records = serializer.validated_data['records']
        created_count = 0
        updated_count = 0

        for record in records:
            user_id = record.get('user_id')
            att_status = record.get('status', 'present')
            check_in = record.get('check_in')
            check_out = record.get('check_out')
            notes = record.get('notes', '')

            try:
                user = User.objects.get(id=user_id)
                obj, created = Attendance.objects.update_or_create(
                    user=user,
                    date=date,
                    defaults={
                        'status': att_status,
                        'check_in': check_in,
                        'check_out': check_out,
                        'notes': notes,
                        'marked_by': request.user,
                    }
                )
                if created:
                    created_count += 1
                else:
                    updated_count += 1
            except User.DoesNotExist:
                continue

        return Response({
            'detail': f'{created_count} created, {updated_count} updated.',
            'created': created_count,
            'updated': updated_count,
        })

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def check_in(self, request):
        """Self check-in for authenticated user."""
        today = timezone.now().date()
        now = timezone.now().time()

        obj, created = Attendance.objects.get_or_create(
            user=request.user,
            date=today,
            defaults={
                'check_in': now,
                'status': 'present',
                'marked_by': request.user,
            }
        )

        if not created and obj.check_in:
            return Response({'detail': 'Already checked in today.'}, status=status.HTTP_400_BAD_REQUEST)

        if not created:
            obj.check_in = now
            obj.status = 'present'
            obj.save()

        return Response(AttendanceSerializer(obj).data)

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated])
    def check_out(self, request):
        """Self check-out for authenticated user."""
        today = timezone.now().date()
        now = timezone.now().time()

        try:
            obj = Attendance.objects.get(user=request.user, date=today)
        except Attendance.DoesNotExist:
            return Response({'detail': 'No check-in found for today.'}, status=status.HTTP_400_BAD_REQUEST)

        if obj.check_out:
            return Response({'detail': 'Already checked out today.'}, status=status.HTTP_400_BAD_REQUEST)

        obj.check_out = now
        obj.save()
        return Response(AttendanceSerializer(obj).data)

    @action(detail=False, methods=['get'])
    def today(self, request):
        """Get today's attendance summary."""
        today = timezone.now().date()
        total_users = User.objects.filter(is_active=True).exclude(role='admin').count()
        today_records = Attendance.objects.filter(date=today)

        present = today_records.filter(status='present').count()
        absent_count = total_users - today_records.count()
        late = today_records.filter(status='late').count()
        on_leave = today_records.filter(status='leave').count()
        half_day = today_records.filter(status='half_day').count()

        records = AttendanceSerializer(today_records[:50], many=True).data

        return Response({
            'date': today,
            'total_users': total_users,
            'present': present,
            'absent': absent_count,
            'late': late,
            'on_leave': on_leave,
            'half_day': half_day,
            'attendance_rate': round((present + late + half_day) / total_users * 100, 1) if total_users > 0 else 0,
            'records': records,
        })

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """Dashboard analytics — trends, department stats, monthly data."""
        today = timezone.now().date()
        total_users = User.objects.filter(is_active=True).exclude(role='admin').count()

        # Today's stats
        today_records = Attendance.objects.filter(date=today)
        present_today = today_records.filter(status__in=['present', 'late', 'half_day']).count()
        absent_today = total_users - today_records.count()
        leave_today = today_records.filter(status='leave').count()
        late_today = today_records.filter(status='late').count()

        # Monthly trend (last 6 months)
        monthly_trend = []
        for i in range(5, -1, -1):
            month_date = today.replace(day=1) - timedelta(days=i * 30)
            month_start = month_date.replace(day=1)
            _, last_day = calendar.monthrange(month_start.year, month_start.month)
            month_end = month_start.replace(day=last_day)

            month_records = Attendance.objects.filter(date__gte=month_start, date__lte=month_end)
            total_possible = total_users * last_day
            present_count = month_records.filter(status__in=['present', 'late', 'half_day']).count()

            monthly_trend.append({
                'month': month_start.strftime('%b %Y'),
                'present': present_count,
                'absent': total_possible - month_records.count() if total_possible > 0 else 0,
                'leave': month_records.filter(status='leave').count(),
                'rate': round(present_count / total_possible * 100, 1) if total_possible > 0 else 0,
            })

        # Weekly trend (last 7 days)
        weekly_trend = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_records = Attendance.objects.filter(date=day)
            present_count = day_records.filter(status__in=['present', 'late', 'half_day']).count()
            weekly_trend.append({
                'date': day.strftime('%a'),
                'full_date': str(day),
                'present': present_count,
                'absent': total_users - day_records.count(),
                'late': day_records.filter(status='late').count(),
                'leave': day_records.filter(status='leave').count(),
            })

        # Status distribution for today
        status_distribution = [
            {'name': 'Present', 'value': today_records.filter(status='present').count()},
            {'name': 'Late', 'value': today_records.filter(status='late').count()},
            {'name': 'Absent', 'value': max(0, absent_today)},
            {'name': 'Leave', 'value': leave_today},
            {'name': 'Half Day', 'value': today_records.filter(status='half_day').count()},
        ]

        # Recent activity
        recent = Attendance.objects.select_related('user', 'user__department').order_by('-created_at')[:10]

        return Response({
            'total_users': total_users,
            'present_today': present_today,
            'absent_today': absent_today,
            'leave_today': leave_today,
            'late_today': late_today,
            'attendance_rate': round(present_today / total_users * 100, 1) if total_users > 0 else 0,
            'monthly_trend': monthly_trend,
            'weekly_trend': weekly_trend,
            'status_distribution': status_distribution,
            'recent_activity': AttendanceSerializer(recent, many=True).data,
        })

    @action(detail=False, methods=['get'])
    def user_summary(self, request):
        """Get attendance summary for a specific user."""
        user_id = request.query_params.get('user_id', request.user.id)
        month = request.query_params.get('month', timezone.now().month)
        year = request.query_params.get('year', timezone.now().year)

        records = Attendance.objects.filter(
            user_id=user_id,
            date__month=int(month),
            date__year=int(year)
        )

        _, total_days = calendar.monthrange(int(year), int(month))

        return Response({
            'user_id': user_id,
            'month': int(month),
            'year': int(year),
            'total_days': total_days,
            'present': records.filter(status='present').count(),
            'absent': total_days - records.count(),
            'late': records.filter(status='late').count(),
            'leave': records.filter(status='leave').count(),
            'half_day': records.filter(status='half_day').count(),
            'records': AttendanceSerializer(records, many=True).data,
        })


class LeaveRequestViewSet(viewsets.ModelViewSet):
    """CRUD for leave requests."""
    queryset = LeaveRequest.objects.select_related('user', 'reviewed_by').all()
    serializer_class = LeaveRequestSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'leave_type', 'user']
    search_fields = ['user__username', 'reason']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == 'student':
            qs = qs.filter(user=user)
        elif user.role == 'teacher' and user.department:
            qs = qs.filter(user__department=user.department)
        return qs

    def get_permissions(self):
        if self.action == 'destroy':
            return [IsAdmin()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'], permission_classes=[IsTeacherOrAdmin])
    def review(self, request, pk=None):
        """Approve or reject a leave request."""
        leave = self.get_object()
        serializer = LeaveReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        leave.status = serializer.validated_data['status']
        leave.review_notes = serializer.validated_data.get('review_notes', '')
        leave.reviewed_by = request.user
        leave.save()

        # If approved, mark attendance as leave for those dates
        if leave.status == 'approved':
            current_date = leave.start_date
            while current_date <= leave.end_date:
                Attendance.objects.update_or_create(
                    user=leave.user,
                    date=current_date,
                    defaults={'status': 'leave', 'notes': f'Leave: {leave.reason}', 'marked_by': request.user}
                )
                current_date += timedelta(days=1)

        return Response(LeaveRequestSerializer(leave).data)

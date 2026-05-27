from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Q, Avg
from django.utils import timezone

from .models import Department
from .serializers import DepartmentSerializer, DepartmentListSerializer
from accounts.permissions import IsAdmin, ReadOnlyOrAdmin


class DepartmentViewSet(viewsets.ModelViewSet):
    """Full CRUD for departments. Read-only for non-admins."""
    queryset = Department.objects.select_related('head').annotate(
        member_count=Count('members', filter=Q(members__is_active=True))
    )
    serializer_class = DepartmentSerializer
    permission_classes = [ReadOnlyOrAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['is_active']
    search_fields = ['name', 'code', 'description']
    ordering_fields = ['name', 'created_at', 'member_count']
    ordering = ['name']

    def get_serializer_class(self):
        if self.action == 'list' and self.request.query_params.get('compact'):
            return DepartmentListSerializer
        return DepartmentSerializer

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Department statistics for dashboard."""
        today = timezone.now().date()
        departments = Department.objects.filter(is_active=True).annotate(
            total_members=Count('members', filter=Q(members__is_active=True)),
        )

        dept_data = []
        for dept in departments:
            present = dept.members.filter(
                is_active=True,
                attendance_records__date=today,
                attendance_records__status='present'
            ).distinct().count()

            dept_data.append({
                'id': dept.id,
                'name': dept.name,
                'code': dept.code,
                'total_members': dept.total_members,
                'present_today': present,
                'attendance_rate': round((present / dept.total_members * 100), 1) if dept.total_members > 0 else 0,
            })

        return Response(dept_data)

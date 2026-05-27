import io
import calendar
from datetime import timedelta

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Q
from django.http import HttpResponse
from django.utils import timezone

from .models import Report
from .serializers import ReportSerializer, ReportCreateSerializer
from accounts.permissions import IsTeacherOrAdmin
from accounts.models import User
from attendance.models import Attendance


class ReportViewSet(viewsets.ModelViewSet):
    """CRUD for reports with generation, export to Excel/PDF."""
    queryset = Report.objects.select_related('generated_by', 'department').all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['report_type', 'department']
    search_fields = ['title', 'description']
    ordering = ['-created_at']
    permission_classes = [IsTeacherOrAdmin]

    def get_serializer_class(self):
        if self.action == 'create':
            return ReportCreateSerializer
        return ReportSerializer

    def perform_create(self, serializer):
        """Generate report data when creating."""
        report = serializer.save(generated_by=self.request.user)
        data = self._generate_report_data(report)
        report.data = data
        report.save()

    def _generate_report_data(self, report):
        """Generate attendance statistics for the report period."""
        qs = Attendance.objects.filter(
            date__gte=report.date_from,
            date__lte=report.date_to
        )
        if report.department:
            qs = qs.filter(user__department=report.department)

        total_users = User.objects.filter(is_active=True).exclude(role='admin')
        if report.department:
            total_users = total_users.filter(department=report.department)
        user_count = total_users.count()

        total_days = (report.date_to - report.date_from).days + 1
        total_possible = user_count * total_days

        present = qs.filter(status__in=['present', 'late', 'half_day']).count()
        absent = total_possible - qs.count()
        late = qs.filter(status='late').count()
        leave = qs.filter(status='leave').count()

        # Daily breakdown
        daily = []
        current = report.date_from
        while current <= report.date_to:
            day_qs = qs.filter(date=current)
            daily.append({
                'date': str(current),
                'present': day_qs.filter(status__in=['present', 'late', 'half_day']).count(),
                'absent': user_count - day_qs.count(),
                'late': day_qs.filter(status='late').count(),
                'leave': day_qs.filter(status='leave').count(),
            })
            current += timedelta(days=1)

        # Per-user breakdown
        user_stats = []
        for user in total_users[:100]:
            user_qs = qs.filter(user=user)
            user_stats.append({
                'user_id': user.id,
                'name': user.get_full_name() or user.username,
                'present': user_qs.filter(status__in=['present', 'late', 'half_day']).count(),
                'absent': total_days - user_qs.count(),
                'late': user_qs.filter(status='late').count(),
                'leave': user_qs.filter(status='leave').count(),
                'rate': round(user_qs.filter(status__in=['present', 'late', 'half_day']).count() / total_days * 100, 1) if total_days > 0 else 0,
            })

        return {
            'summary': {
                'total_users': user_count,
                'total_days': total_days,
                'total_records': qs.count(),
                'present': present,
                'absent': max(0, absent),
                'late': late,
                'leave': leave,
                'attendance_rate': round(present / total_possible * 100, 1) if total_possible > 0 else 0,
            },
            'daily': daily,
            'user_stats': user_stats,
        }

    @action(detail=True, methods=['get'])
    def export_excel(self, request, pk=None):
        """Export report as Excel file."""
        try:
            import openpyxl
        except ImportError:
            return Response({'detail': 'openpyxl not installed.'}, status=500)

        report = self.get_object()
        wb = openpyxl.Workbook()

        # Summary sheet
        ws = wb.active
        ws.title = 'Summary'
        summary = report.data.get('summary', {})
        ws.append(['RollCallX — Attendance Report'])
        ws.append([report.title])
        ws.append([f"Period: {report.date_from} to {report.date_to}"])
        ws.append([])
        ws.append(['Metric', 'Value'])
        for key, val in summary.items():
            ws.append([key.replace('_', ' ').title(), val])

        # Daily sheet
        ws2 = wb.create_sheet('Daily Breakdown')
        ws2.append(['Date', 'Present', 'Absent', 'Late', 'Leave'])
        for day in report.data.get('daily', []):
            ws2.append([day['date'], day['present'], day['absent'], day['late'], day['leave']])

        # User stats sheet
        ws3 = wb.create_sheet('User Statistics')
        ws3.append(['Name', 'Present', 'Absent', 'Late', 'Leave', 'Rate %'])
        for user in report.data.get('user_stats', []):
            ws3.append([user['name'], user['present'], user['absent'], user['late'], user['leave'], user['rate']])

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        response = HttpResponse(
            buffer.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="report_{report.id}.xlsx"'
        return response

    @action(detail=True, methods=['get'])
    def export_pdf(self, request, pk=None):
        """Export report as PDF file."""
        try:
            from reportlab.lib.pagesizes import A4
            from reportlab.lib import colors
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
            from reportlab.lib.styles import getSampleStyleSheet
        except ImportError:
            return Response({'detail': 'reportlab not installed.'}, status=500)

        report = self.get_object()
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        # Title
        elements.append(Paragraph(f"RollCallX — {report.title}", styles['Title']))
        elements.append(Paragraph(f"Period: {report.date_from} to {report.date_to}", styles['Normal']))
        elements.append(Spacer(1, 20))

        # Summary table
        summary = report.data.get('summary', {})
        summary_data = [['Metric', 'Value']]
        for key, val in summary.items():
            summary_data.append([key.replace('_', ' ').title(), str(val)])

        t = Table(summary_data, colWidths=[250, 150])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6366f1')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 20))

        # User stats table
        user_stats = report.data.get('user_stats', [])
        if user_stats:
            elements.append(Paragraph("User Statistics", styles['Heading2']))
            user_data = [['Name', 'Present', 'Absent', 'Late', 'Leave', 'Rate %']]
            for u in user_stats[:50]:
                user_data.append([u['name'], u['present'], u['absent'], u['late'], u['leave'], f"{u['rate']}%"])

            t2 = Table(user_data, colWidths=[150, 60, 60, 60, 60, 60])
            t2.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6366f1')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('ALIGN', (0, 0), (0, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 8),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
            ]))
            elements.append(t2)

        doc.build(elements)
        buffer.seek(0)

        response = HttpResponse(buffer.getvalue(), content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="report_{report.id}.pdf"'
        return response

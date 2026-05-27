from django.db import models
from django.conf import settings


class Report(models.Model):
    """Generated attendance reports."""

    class ReportType(models.TextChoices):
        DAILY = 'daily', 'Daily Report'
        WEEKLY = 'weekly', 'Weekly Report'
        MONTHLY = 'monthly', 'Monthly Report'
        CUSTOM = 'custom', 'Custom Report'
        DEPARTMENT = 'department', 'Department Report'

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    report_type = models.CharField(max_length=15, choices=ReportType.choices)
    generated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='generated_reports'
    )
    department = models.ForeignKey(
        'departments.Department',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='reports'
    )
    date_from = models.DateField()
    date_to = models.DateField()
    data = models.JSONField(default=dict, blank=True)
    file_path = models.FileField(upload_to='reports/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.report_type})"

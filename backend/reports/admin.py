from django.contrib import admin
from .models import Report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'report_type', 'generated_by', 'department', 'date_from', 'date_to', 'created_at')
    list_filter = ('report_type', 'department')
    search_fields = ('title', 'description')
    ordering = ('-created_at',)

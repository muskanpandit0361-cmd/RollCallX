from django.contrib import admin
from .models import Attendance, LeaveRequest


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'date', 'status', 'check_in', 'check_out', 'marked_by')
    list_filter = ('status', 'date', 'user__department')
    search_fields = ('user__username', 'user__first_name', 'user__last_name')
    ordering = ('-date',)
    date_hierarchy = 'date'


@admin.register(LeaveRequest)
class LeaveRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'leave_type', 'start_date', 'end_date', 'status', 'reviewed_by')
    list_filter = ('status', 'leave_type')
    search_fields = ('user__username', 'reason')
    ordering = ('-created_at',)

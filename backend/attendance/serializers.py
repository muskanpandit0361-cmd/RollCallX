from rest_framework import serializers
from django.utils import timezone
from .models import Attendance, LeaveRequest


class AttendanceSerializer(serializers.ModelSerializer):
    """Full attendance serializer."""
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    department_name = serializers.CharField(source='user.department.name', read_only=True, default=None)
    marked_by_name = serializers.CharField(source='marked_by.get_full_name', read_only=True, default=None)
    working_hours = serializers.FloatField(read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id', 'user', 'user_name', 'username', 'department_name',
            'date', 'check_in', 'check_out', 'status', 'notes',
            'marked_by', 'marked_by_name', 'working_hours',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AttendanceCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating attendance."""

    class Meta:
        model = Attendance
        fields = ['user', 'date', 'check_in', 'check_out', 'status', 'notes']

    def validate(self, attrs):
        # Prevent future dates
        if attrs.get('date') and attrs['date'] > timezone.now().date():
            raise serializers.ValidationError({'date': 'Cannot mark attendance for future dates.'})
        return attrs

    def create(self, validated_data):
        validated_data['marked_by'] = self.context['request'].user
        return super().create(validated_data)


class BulkAttendanceSerializer(serializers.Serializer):
    """Serializer for bulk attendance marking."""
    date = serializers.DateField()
    records = serializers.ListField(
        child=serializers.DictField(child=serializers.CharField()),
        min_length=1
    )

    def validate_date(self, value):
        if value > timezone.now().date():
            raise serializers.ValidationError('Cannot mark attendance for future dates.')
        return value


class LeaveRequestSerializer(serializers.ModelSerializer):
    """Full leave request serializer."""
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.get_full_name', read_only=True, default=None)
    days = serializers.IntegerField(read_only=True)

    class Meta:
        model = LeaveRequest
        fields = [
            'id', 'user', 'user_name', 'leave_type', 'start_date', 'end_date',
            'reason', 'status', 'reviewed_by', 'reviewed_by_name',
            'review_notes', 'days', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'status', 'reviewed_by', 'review_notes', 'created_at', 'updated_at']

    def validate(self, attrs):
        if attrs.get('end_date') and attrs.get('start_date'):
            if attrs['end_date'] < attrs['start_date']:
                raise serializers.ValidationError({'end_date': 'End date must be after start date.'})
        return attrs

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class LeaveReviewSerializer(serializers.Serializer):
    """Serializer for approving/rejecting leave requests."""
    status = serializers.ChoiceField(choices=['approved', 'rejected'])
    review_notes = serializers.CharField(required=False, allow_blank=True, default='')

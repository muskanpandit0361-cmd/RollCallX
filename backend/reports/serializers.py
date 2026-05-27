from rest_framework import serializers
from .models import Report


class ReportSerializer(serializers.ModelSerializer):
    """Full report serializer."""
    generated_by_name = serializers.CharField(source='generated_by.get_full_name', read_only=True, default=None)
    department_name = serializers.CharField(source='department.name', read_only=True, default=None)

    class Meta:
        model = Report
        fields = [
            'id', 'title', 'description', 'report_type',
            'generated_by', 'generated_by_name',
            'department', 'department_name',
            'date_from', 'date_to', 'data', 'file_path', 'created_at',
        ]
        read_only_fields = ['id', 'generated_by', 'data', 'file_path', 'created_at']


class ReportCreateSerializer(serializers.ModelSerializer):
    """Serializer for generating new reports."""

    class Meta:
        model = Report
        fields = ['title', 'description', 'report_type', 'department', 'date_from', 'date_to']

    def validate(self, attrs):
        if attrs['date_to'] < attrs['date_from']:
            raise serializers.ValidationError({'date_to': 'End date must be after start date.'})
        return attrs

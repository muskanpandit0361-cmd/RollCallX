from rest_framework import serializers
from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):
    """Full department serializer."""
    member_count = serializers.IntegerField(read_only=True, default=0)
    head_name = serializers.CharField(source='head.get_full_name', read_only=True, default=None)

    class Meta:
        model = Department
        fields = [
            'id', 'name', 'code', 'description', 'head', 'head_name',
            'is_active', 'member_count', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_code(self, value):
        return value.upper()


class DepartmentListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for dropdowns."""
    member_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Department
        fields = ['id', 'name', 'code', 'member_count', 'is_active']

from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True, default='System')
    username = serializers.CharField(source='user.username', read_only=True, default='system')

    class Meta:
        model = AuditLog
        fields = [
            'id', 'user', 'user_name', 'username', 'action',
            'model_name', 'object_id', 'changes', 'ip_address', 'timestamp',
        ]
        read_only_fields = fields

from django.db import models
from django.conf import settings


class AuditLog(models.Model):
    """Tracks all significant actions in the system."""

    class Action(models.TextChoices):
        CREATE = 'create', 'Created'
        UPDATE = 'update', 'Updated'
        DELETE = 'delete', 'Deleted'
        LOGIN = 'login', 'Logged In'
        LOGOUT = 'logout', 'Logged Out'
        EXPORT = 'export', 'Exported'
        BULK_MARK = 'bulk_mark', 'Bulk Marked'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='audit_logs'
    )
    action = models.CharField(max_length=15, choices=Action.choices)
    model_name = models.CharField(max_length=50)
    object_id = models.CharField(max_length=50, blank=True)
    changes = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.user} — {self.action} — {self.model_name} — {self.timestamp:%Y-%m-%d %H:%M}"

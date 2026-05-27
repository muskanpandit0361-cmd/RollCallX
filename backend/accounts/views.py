from rest_framework import viewsets, status, generics
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Count, Q
from django.utils import timezone

from .models import User
from .serializers import (
    CustomTokenObtainPairSerializer,
    UserSerializer,
    UserCreateSerializer,
    UserUpdateSerializer,
    ChangePasswordSerializer,
    ProfileSerializer,
)
from .permissions import IsAdmin, IsTeacherOrAdmin, IsOwnerOrAdmin


# ─── JWT Auth Views ─────────────────────────────────────────────────────────

class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom login view that returns user data along with JWT tokens."""
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Blacklist the refresh token to logout."""
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        return Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)
    except Exception:
        return Response({'detail': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


# ─── User Management ViewSet ────────────────────────────────────────────────

class UserViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for user management (admin only for create/update/delete).
    Teachers can list/retrieve. Students can only see their own profile.
    """
    queryset = User.objects.select_related('department').all()
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['role', 'department', 'is_active']
    search_fields = ['username', 'first_name', 'last_name', 'email', 'employee_id']
    ordering_fields = ['date_joined', 'username', 'first_name']
    ordering = ['-date_joined']

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        if self.action in ('update', 'partial_update'):
            return UserUpdateSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsAdmin()]
        if self.action in ('update', 'partial_update'):
            return [IsTeacherOrAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'student':
            return User.objects.filter(id=user.id)
        return super().get_queryset()

    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def toggle_active(self, request, pk=None):
        """Activate/deactivate a user account."""
        user = self.get_object()
        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])
        return Response({
            'detail': f"User {'activated' if user.is_active else 'deactivated'}.",
            'is_active': user.is_active,
        })

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Return user statistics for dashboard."""
        qs = User.objects.all()
        return Response({
            'total_users': qs.count(),
            'active_users': qs.filter(is_active=True).count(),
            'admins': qs.filter(role='admin').count(),
            'teachers': qs.filter(role='teacher').count(),
            'students': qs.filter(role='student').count(),
            'by_department': list(
                qs.filter(department__isnull=False)
                .values('department__name')
                .annotate(count=Count('id'))
                .order_by('-count')
            ),
        })


# ─── Profile Views ──────────────────────────────────────────────────────────

@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    """Get or update the authenticated user's own profile."""
    user = request.user
    if request.method == 'GET':
        serializer = ProfileSerializer(user)
        return Response(serializer.data)
    serializer = ProfileSerializer(user, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    """Change authenticated user's password."""
    serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
    serializer.is_valid(raise_exception=True)
    request.user.set_password(serializer.validated_data['new_password'])
    request.user.save()
    return Response({'detail': 'Password changed successfully.'})

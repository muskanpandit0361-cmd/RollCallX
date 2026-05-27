from django.urls import path
from .views import get_teachers
from .views import (
    get_students,
    add_student,
    delete_student,
    get_subjects,
    add_subject,
    subject_detail,
    get_attendance,
    login_user
)

urlpatterns = [
    # Students
    path('students/', get_students),
    path('add-student/', add_student),
    path('delete-student/<int:id>/', delete_student),

    # Subjects ✅ (FIXED)
    path('subjects/', get_subjects),        # GET
    path('add-subject/', add_subject),      # POST
    path('subjects/<int:id>/', subject_detail),  # PUT + DELETE

    # Others
    path('attendance/', get_attendance),
    path('login/', login_user),

    path('teachers/', get_teachers),
]
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Student, Subject, Attendance
from datetime import date
from .models import Student
from django.contrib.auth import get_user_model
from django.contrib.auth import authenticate
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view
from .models import Teacher

User = get_user_model()


@api_view(['POST'])
def mark_attendance(request):
    student_id = request.data.get('student_id')
    subject_id = request.data.get('subject_id')
    status = request.data.get('status')

    try:
        student = Student.objects.get(id=student_id)
        subject = Subject.objects.get(id=subject_id)

        attendance, created = Attendance.objects.get_or_create(
            student=student,
            subject=subject,
            date=date.today(),
            defaults={'status': status}
        )

        if not created:
            attendance.status = status
            attendance.save()

        return Response({"message": "Attendance marked successfully"})

    except Exception as e:
        return Response({"error": str(e)})
    
from rest_framework.response import Response
from .models import Student

@api_view(['GET'])
def get_students(request):
    students = Student.objects.all()
    data = []

    for student in students:
        data.append({
            "id": student.id,
            "name": student.user.username,
            "class_name": student.class_name
        })

    return Response(data)

@api_view(['POST'])
def add_student(request):
    name = request.data.get('name')
    class_name = request.data.get('class_name')

    # Avoid duplicate username
    if User.objects.filter(username=name).exists():
        name = name + str(User.objects.count())

    user = User.objects.create(username=name)

    student = Student.objects.create(
        user=user,
        class_name=class_name
    )

    return Response({
        "id": student.id,
        "name": student.user.username,
        "class_name": student.class_name
    })

@api_view(['DELETE'])
def delete_student(request, id):
    try:
        student = Student.objects.get(id=id)
        student.delete()
        return Response({"message": "Deleted successfully"})
    except Student.DoesNotExist:
        return Response({"error": "Student not found"})

@api_view(['PUT'])
def update_student(request, id):
    try:
        student = Student.objects.get(id=id)

        name = request.data.get('name')
        class_name = request.data.get('class_name')

        # update username (since you're using custom user)
        student.user.username = name
        student.user.save()

        student.class_name = class_name
        student.save()

        return Response({
            "id": student.id,
            "name": student.user.username,
            "class_name": student.class_name
        })

    except Student.DoesNotExist:
        return Response({"error": "Student not found"})
    

@api_view(['GET'])
def get_subjects(request):
    subjects = Subject.objects.all()
    data = [
    {
        "id": s.id,
        "name": s.name,
        "teacher": s.teacher.user.username
    }
    for s in subjects
]
    return Response(data)

@api_view(['POST'])
def add_subject(request):
    name = request.data.get('name')

    if not name:
        return Response({"error": "Name is required"}, status=400)

    try:
        teacher = Teacher.objects.first()

        # 🔥 DEBUG LINE (IMPORTANT)
        print("Teacher found:", teacher)

        if teacher is None:
            return Response({"error": "No teacher found in DB"}, status=400)

        subject = Subject.objects.create(
            name=name,
            teacher=teacher
        )

        return Response({
            "id": subject.id,
            "name": subject.name
        })

    except Exception as e:
        print("ERROR:", str(e))   # 🔥 IMPORTANT
        return Response({"error": str(e)}, status=500)



@api_view(['PUT', 'DELETE'])
def subject_detail(request, id):
    try:
        subject = Subject.objects.get(id=id)

        if request.method == 'PUT':
            subject.name = request.data.get('name')
            subject.save()
            return Response({
                "id": subject.id,
                "name": subject.name
            })

        elif request.method == 'DELETE':
            subject.delete()
            return Response({"message": "Deleted successfully"})

    except Subject.DoesNotExist:
        return Response({"error": "Subject not found"})
    



@api_view(['GET'])
def get_attendance(request):
    records = Attendance.objects.all()

    data = []
    for a in records:
        data.append({
            "student": a.student.user.username,
            "subject": a.subject.name,
            "date": a.date,
            "status": a.status
        })

    return Response(data)    

@api_view(['POST'])
def login_user(request):
    username = request.data.get("username")
    password = request.data.get("password")

    user = authenticate(username=username, password=password)

    if user:
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            "token": token.key,
            "role": user.role
        })

    return Response({"error": "Invalid credentials"}, status=400)  

@api_view(['GET'])
def get_teachers(request):
    users = User.objects.all()  # simple for now
    data = [{"id": u.id, "username": u.username} for u in users]
    return Response(data)
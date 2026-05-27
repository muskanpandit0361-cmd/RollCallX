import random
from datetime import date, time, timedelta
from django.core.management.base import BaseCommand
from accounts.models import User
from departments.models import Department
from attendance.models import Attendance


class Command(BaseCommand):
    help = 'Seed the database with sample data for development'

    def handle(self, *args, **options):
        self.stdout.write('[*] Seeding database...\n')

        # Create departments
        dept_data = [
            ('Computer Science', 'CS', 'Computer Science & Engineering'),
            ('Electrical Engineering', 'EE', 'Electrical & Electronics Engineering'),
            ('Mechanical Engineering', 'ME', 'Mechanical Engineering'),
            ('Mathematics', 'MATH', 'Mathematics Department'),
            ('Physics', 'PHY', 'Physics Department'),
        ]

        departments = []
        for name, code, desc in dept_data:
            dept, created = Department.objects.get_or_create(
                code=code,
                defaults={'name': name, 'description': desc}
            )
            departments.append(dept)
            if created:
                self.stdout.write(f'  [+] Department: {name}')

        # Create admin
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@rollcallx.com',
                'first_name': 'System',
                'last_name': 'Admin',
                'role': 'admin',
                'employee_id': 'ADM001',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        if created:
            admin_user.set_password('admin123')
            admin_user.save()
            self.stdout.write('  [+] Admin: admin / admin123')

        # Create teachers
        teacher_names = [
            ('john.smith', 'John', 'Smith', 'TCH001'),
            ('sarah.jones', 'Sarah', 'Jones', 'TCH002'),
            ('david.wilson', 'David', 'Wilson', 'TCH003'),
            ('emily.brown', 'Emily', 'Brown', 'TCH004'),
            ('michael.davis', 'Michael', 'Davis', 'TCH005'),
        ]

        teachers = []
        for i, (uname, fname, lname, eid) in enumerate(teacher_names):
            teacher, created = User.objects.get_or_create(
                username=uname,
                defaults={
                    'email': f'{uname}@rollcallx.com',
                    'first_name': fname,
                    'last_name': lname,
                    'role': 'teacher',
                    'department': departments[i % len(departments)],
                    'employee_id': eid,
                    'phone': f'+91-98765-{random.randint(10000, 99999)}',
                }
            )
            if created:
                teacher.set_password('teacher123')
                teacher.save()
                self.stdout.write(f'  [+] Teacher: {uname} / teacher123')
            teachers.append(teacher)

        # Set department heads
        for i, dept in enumerate(departments):
            if not dept.head and i < len(teachers):
                dept.head = teachers[i]
                dept.save()

        # Create students
        student_first = ['Alex', 'Priya', 'Ravi', 'Ananya', 'Arjun', 'Meera', 'Rahul', 'Neha', 'Vikram', 'Sita',
                         'Aditya', 'Kavya', 'Rohan', 'Divya', 'Karan', 'Pooja', 'Amit', 'Shreya', 'Nikhil', 'Anjali',
                         'Saurabh', 'Tanya', 'Varun', 'Isha', 'Deepak']
        student_last = ['Kumar', 'Sharma', 'Patel', 'Singh', 'Gupta', 'Verma', 'Joshi', 'Rao', 'Reddy', 'Nair',
                        'Mehta', 'Chauhan', 'Thakur', 'Malhotra', 'Bhat']

        students = []
        for i in range(25):
            fname = student_first[i]
            lname = random.choice(student_last)
            uname = f'{fname.lower()}.{lname.lower()}'

            student, created = User.objects.get_or_create(
                username=uname,
                defaults={
                    'email': f'{uname}@student.rollcallx.com',
                    'first_name': fname,
                    'last_name': lname,
                    'role': 'student',
                    'department': random.choice(departments),
                    'employee_id': f'STU{i+1:03d}',
                    'phone': f'+91-90000-{random.randint(10000, 99999)}',
                }
            )
            if created:
                student.set_password('student123')
                student.save()
            students.append(student)

        self.stdout.write(f'  [+] {len(students)} students created')

        # Generate attendance data for last 30 days
        today = date.today()
        statuses = ['present', 'present', 'present', 'present', 'present',
                     'present', 'late', 'late', 'absent', 'leave']
        count = 0

        for day_offset in range(30, 0, -1):
            current_date = today - timedelta(days=day_offset)
            # Skip weekends
            if current_date.weekday() >= 5:
                continue

            for student in students:
                att_status = random.choice(statuses)
                check_in = None
                check_out = None

                if att_status in ('present', 'late'):
                    h = 9 if att_status == 'present' else random.randint(9, 10)
                    m = random.randint(0, 30) if att_status == 'present' else random.randint(15, 59)
                    check_in = time(h, m)
                    check_out = time(random.randint(16, 18), random.randint(0, 59))

                _, created = Attendance.objects.get_or_create(
                    user=student,
                    date=current_date,
                    defaults={
                        'status': att_status,
                        'check_in': check_in,
                        'check_out': check_out,
                        'marked_by': random.choice(teachers),
                    }
                )
                if created:
                    count += 1

        self.stdout.write(f'  [+] {count} attendance records created')
        self.stdout.write(self.style.SUCCESS('\n[OK] Seeding complete!'))
        self.stdout.write('\n  Login credentials:')
        self.stdout.write('  Admin:   admin / admin123')
        self.stdout.write('  Teacher: john.smith / teacher123')
        self.stdout.write('  Student: alex.kumar / student123')

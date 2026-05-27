# RollCallX — Enterprise Attendance & Leave Management System

[![Django](https://img.shields.io/badge/Django-5.0+-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Redux](https://img.shields.io/badge/Redux-Toolkit-764ABC?style=for-the-badge&logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-v4.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**RollCallX** is a modern, enterprise-grade Full-Stack Attendance and Leave Management System. Designed for performance, accessibility, and clean user experience, it streamlines daily check-ins/outs, tracks attendance trends via interactive charts, simplifies leave workflows, and provides secure role-based access control.

---

## 🚀 Key Features

*   **🔒 Secure JWT Authentication**: Role-based access control (RBAC) categorizing users into Admins, Department Heads, and Employees. Frontend routes are fully protected using React Router and Redux state.
*   **📊 Interactive Analytics Dashboard**: Real-time KPI cards (Present, Absent, On Leave, Pending requests) and beautiful statistical charts (Recharts) detailing daily/weekly attendance trends and department metrics.
*   **⏱️ Precision Attendance Logging**: Daily check-in/out tracking with automated working hours calculation, status assignment (Present, Absent, Late, On Leave, Half Day), and manual admin corrections.
*   **📅 Leave Management System**: Complete request, review, and approval workflow supporting casual, sick, earned, or custom leave types with automated duration calculation.
*   **🏢 Department Management**: Organizes workforce into separate departments with designated heads, tracking operational metadata.
*   **📑 Enterprise Report Exports**: Generate and download detailed attendance reports in **PDF** (ReportLab) and **Excel** (OpenPyXL) format.
*   **🛡️ Comprehensive Audit Logging**: Automatic JSON-based tracking of all critical operations (logins, creates, updates, deletes, and bulk changes) logged along with IP addresses for compliance.

---

## 🛠️ Tech Stack

### Backend
*   **Framework**: Django & Django REST Framework (DRF)
*   **Authentication**: SimpleJWT (JSON Web Tokens)
*   **Database**: PostgreSQL (psycopg2) / SQLite (development)
*   **Features & Formatting**: Django Filters, OpenPyXL (Excel), ReportLab (PDF), Pillow (Image/Profile support)

### Frontend
*   **Core**: React 19 & Vite 8
*   **State Management**: Redux Toolkit & React Redux
*   **Styling**: Tailwind CSS v4 & Radix UI primitives (accessible dialogs, select inputs, dropdowns)
*   **Visuals & Feedback**: Recharts (dynamic charts), Lucide React (icons), Sonner (sleek toast notifications)

---

## 📁 Architecture & File Structure

```text
rollcallx/
├── backend/                  # Django REST API Backend
│   ├── accounts/             # Authentication & token endpoints
│   ├── attendance/           # Core models (Attendance, LeaveRequest) & APIs
│   ├── audit/                # JSON-based change tracking & logs
│   ├── departments/          # Department hierarchy & operations
│   ├── reports/              # PDF/Excel report generators
│   └── users/                # Extended User models & CRUD
└── frontend/                 # Vite + React Frontend
    ├── src/
    │   ├── components/       # Common & layout components (Sidebar, ProtectedRoute)
    │   ├── pages/            # Core views (Dashboard, Attendance, Leave, Audit, Users)
    │   ├── services/         # Axios API clients & interceptors
    │   └── store/            # Redux store & slices (auth, UI, data)
```

---

## ⚙️ Quick Start

### Prerequisites
*   Python 3.10+
*   Node.js 18+ & npm

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   .\venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up environment variables in a `.env` file:
   ```env
   SECRET_KEY=your-django-secret-key
   DEBUG=True
   ```
5. Apply database migrations:
   ```bash
   python manage.py migrate
   ```
6. Create a superuser (admin account):
   ```bash
   python manage.py createsuperuser
   ```
7. Launch the development server:
   ```bash
   python manage.py runserver
   ```
   *The backend will be available at `http://127.0.0.1:8000`.*

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install the required Node modules:
   ```bash
   npm install
   ```
3. Launch the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend will run at `http://localhost:5173`.*

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).

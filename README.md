# 🏫 نظام الإدارة المدرسية — École Omar Ibn Al Khattab

<div align="center">

![School Management System](https://img.shields.io/badge/Version-1.0.0-green?style=for-the-badge)
![Django](https://img.shields.io/badge/Django-5.x-092E20?style=for-the-badge&logo=django)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![License](https://img.shields.io/badge/License-Private-red?style=for-the-badge)

**A complete bilingual (Arabic/French) school management web application**
**نظام إدارة مدرسية متكامل ثنائي اللغة (العربية/الفرنسية)**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Setup](#-setup--installation) • [Roles](#-user-roles--permissions) • [API](#-api-endpoints)

</div>

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
- [User Roles & Permissions](#-user-roles--permissions)
- [API Endpoints](#-api-endpoints)
- [Test Credentials](#-test-credentials)
- [Development Workflow](#-development-workflow)
- [Future Roadmap](#-future-roadmap)

---

## 📖 Project Overview

This is a full-stack web application built for **École Omar Ibn Al Khattab pour l'Enseignement Primaire Traditionnel — Tanger**.

It provides complete administrative management for the school including:
- Student enrollment and record management
- Daily attendance tracking
- Grade entry and bulletin generation
- Analytics dashboard
- Excel import/export and PDF report generation
- Bilingual interface (Arabic RTL / French LTR)
- Role-based access for admins, teachers, and secretaries

**Built with:** Django REST Framework (backend) + React + Tailwind CSS (frontend)

---

## ✨ Features

### 👨‍🎓 Student Management
- Complete student profiles with photo upload
- 14 data fields: name, DOB, place of birth, document number, parent info, address, health status, observations
- Advanced search by name or registration number
- Filter by level and class
- Soft delete (deactivation without data loss)
- Bulk import from Excel template

### 🏫 Class & Level Management
- 6 school levels (السنة الأولى → السادسة ابتدائي)
- Multiple classes per level (الفصل أ, الفصل ب, ...)
- Teacher assignment to classes
- Student assignment to classes

### 📅 Absence Management
- Daily attendance sheet per class
- Three statuses: Present (حاضر) / Absent (غائب) / Late (متأخر)
- Justified / Unjustified absence tracking
- Monthly statistics per student and class
- Bulk upsert (mark entire class at once)
- Pre-fill existing records on revisit

### 📝 Grades Management
- 7 subjects per level with configurable coefficients
- Grade entry by trimester (3 trimesters)
- Automatic weighted average calculation
- Student ranking with medal system (🥇🥈🥉)
- Appreciation system: ممتاز / جيد جداً / جيد / مقبول / ضعيف
- Spreadsheet-style entry grid with color coding
- PDF bulletin generation per student (Arabic + ReportLab)

### 📊 Dashboard
- Total students, attendance rate, overall average, class count
- Bar charts: student distribution by level, absences by level
- Top 5 most absent students
- Top 5 best performing students
- Quick action buttons

### 📁 Reports & Import/Export
- Export students list to Excel (.xlsx)
- Export absence records to Excel
- Export grade sheets to Excel
- Export individual student bulletin to PDF
- Export entire class bulletins to PDF (one per page)
- Export class list to PDF
- Import students from Excel with validation and error reporting
- Downloadable import template

### 👥 User Management
- Create/edit/deactivate user accounts
- Role assignment (Admin / Teacher / Secretary)
- Password reset by admin
- Teacher-to-class assignment
- Self-protection (cannot deactivate or change own role)
- Soft deactivation (no data loss)

### 🌐 Bilingual Interface
- Full Arabic (RTL) and French (LTR) support
- One-click language toggle in sidebar and login page
- Persisted language preference (localStorage)
- Layout direction switches automatically (RTL ↔ LTR)
- Dynamic date formatting per locale

---

## 🛠 Tech Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.11+ | Runtime |
| Django | 5.x | Web framework |
| Django REST Framework | 3.15 | API layer |
| SimpleJWT | 5.3 | JWT authentication |
| django-cors-headers | 4.4 | CORS handling |
| openpyxl | 3.1.2 | Excel read/write |
| ReportLab | 4.1 | PDF generation |
| arabic-reshaper | 3.0 | Arabic text shaping in PDF |
| python-bidi | 0.4.2 | BiDi algorithm for RTL PDF |
| Pillow | 11.x | Image/photo processing |
| python-decouple | 3.8 | Environment variables |
| SQLite (dev) / PostgreSQL (prod) | — | Database |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3 | UI framework |
| Vite | 6.0 | Build tool |
| Tailwind CSS | 3.4 | Styling + RTL/LTR utilities |
| React Router DOM | 6.28 | Client-side routing |
| Axios | 1.7 | HTTP client + JWT interceptor |
| Recharts | 3.8 | Charts and data visualization |

---

## 📁 Project Structure

```
school-management/
├── backend/
│   ├── apps/
│   │   ├── absences/              # Absence tracking module
│   │   │   ├── models.py          # Absence model
│   │   │   ├── serializers.py     # DRF serializers
│   │   │   ├── views.py           # Attendance & stats views
│   │   │   └── urls.py            # Route definitions
│   │   ├── authentication/        # Auth & user management
│   │   │   ├── management/commands/
│   │   │   │   ├── create_admin.py
│   │   │   │   └── create_test_users.py
│   │   │   ├── models.py          # CustomUser model
│   │   │   ├── permissions.py     # IsAdmin permission
│   │   │   ├── serializers.py     # User CRUD serializers
│   │   │   ├── views.py           # Login, Logout, Me, UserViewSet
│   │   │   └── urls.py
│   │   ├── dashboard/             # Dashboard analytics
│   │   │   └── views.py           # Aggregated stats API
│   │   ├── grades/                # Grades module
│   │   │   ├── management/commands/
│   │   │   │   └── seed_grades.py
│   │   │   ├── models.py          # Subject, Grade, AcademicYear
│   │   │   ├── utils.py           # Average & ranking helpers
│   │   │   ├── views.py           # Grade entry & results
│   │   │   └── urls.py
│   │   ├── reports/               # Excel/PDF generation
│   │   │   ├── excel_utils.py     # openpyxl helpers
│   │   │   ├── pdf_utils.py       # ReportLab + Arabic reshaping
│   │   │   └── views.py           # Export/import endpoints
│   │   └── students/              # Student management
│   │       ├── management/commands/
│   │       │   └── seed_levels.py
│   │       ├── models.py          # Level, Class, Student
│   │       ├── serializers.py     # Student CRUD serializers
│   │       ├── views.py           # Student ViewSet
│   │       └── urls.py
│   ├── config/
│   │   ├── settings.py            # Django settings
│   │   └── urls.py                # Root URL configuration
│   ├── .env                       # Environment variables
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── api/                   # Axios API services
│   │   │   ├── axios.js           # Base Axios instance + interceptor
│   │   │   ├── absences.js
│   │   │   ├── dashboard.js
│   │   │   ├── grades.js
│   │   │   ├── reports.js
│   │   │   ├── students.js
│   │   │   └── users.js
│   │   ├── components/
│   │   │   ├── ui/                # Reusable UI components
│   │   │   │   ├── Badge.jsx
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   ├── PhotoUpload.jsx
│   │   │   │   ├── Select.jsx
│   │   │   │   └── Toast.jsx
│   │   │   ├── Layout.jsx         # Sidebar + main layout
│   │   │   └── ProtectedRoute.jsx # Auth + role guard
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx    # JWT auth + role helpers
│   │   │   └── LanguageContext.jsx # AR/FR language switching
│   │   ├── i18n/
│   │   │   └── translations.js   # All AR + FR strings
│   │   ├── pages/
│   │   │   ├── Absences.jsx       # Attendance + statistics
│   │   │   ├── Dashboard.jsx      # Analytics dashboard
│   │   │   ├── Grades.jsx         # Grade entry + results
│   │   │   ├── Login.jsx          # Login page
│   │   │   ├── Reports.jsx        # Export/import/bulletins
│   │   │   ├── Students.jsx       # Student management
│   │   │   ├── Unauthorized.jsx   # 403 page
│   │   │   └── Users.jsx          # User account management
│   │   ├── App.jsx                # Routes + providers
│   │   ├── index.css              # Tailwind + custom styles
│   │   └── main.jsx               # React entry point
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vite.config.js
│
└── README.md
```

---

## 🚀 Setup & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/school-management.git
cd school-management
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (macOS/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
echo "DEBUG=True" > .env
echo "SECRET_KEY=your-secret-key-here" >> .env

# Run migrations
python manage.py makemigrations
python manage.py migrate

# Seed initial data
python manage.py seed_levels
python manage.py seed_grades

# Create admin account
python manage.py create_admin

# Create test users (optional)
python manage.py create_test_users

# Start the server
python manage.py runserver
```

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

### 4. Access the Application
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000/api/
- **Admin Panel:** http://localhost:8000/admin/

---

## 👤 User Roles & Permissions

| Feature | Admin (مدير) | Teacher (أستاذ) | Secretary (كاتب/ة) |
|---------|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ |
| View Students | ✅ | ✅ | ✅ |
| Add/Edit Students | ✅ | ❌ | ✅ |
| Delete Students | ✅ | ❌ | ✅ |
| Attendance (view) | ✅ | ✅ | ✅ |
| Attendance (mark) | ✅ | ✅ | ❌ |
| Grades (view) | ✅ | ✅ | ❌ |
| Grades (enter) | ✅ | ✅* | ❌ |
| Reports | ✅ | ❌ | ✅ |
| User Management | ✅ | ❌ | ❌ |

> \* Teachers can only enter grades for their assigned class.

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login/` | Login (returns JWT tokens) |
| POST | `/api/auth/logout/` | Logout (blacklist refresh token) |
| GET | `/api/auth/me/` | Current user profile |

### User Management (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/auth/users/` | List all users |
| POST | `/api/auth/users/` | Create new user |
| PUT | `/api/auth/users/:id/` | Update user |
| DELETE | `/api/auth/users/:id/` | Deactivate user (soft) |
| POST | `/api/auth/users/:id/reset-password/` | Reset password |
| POST | `/api/auth/users/:id/activate/` | Reactivate user |

### Students
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students/` | List students (with filters) |
| POST | `/api/students/` | Create student |
| GET | `/api/students/:id/` | Student detail |
| PUT | `/api/students/:id/` | Update student |
| DELETE | `/api/students/:id/` | Soft delete student |
| GET | `/api/levels/` | List all levels |
| GET | `/api/classes/` | List all classes |

### Absences
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/absences/` | List absences (by class + date) |
| POST | `/api/absences/bulk/` | Bulk mark attendance |
| GET | `/api/absences/stats/` | Absence statistics |

### Grades
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/grades/subjects/` | List subjects |
| GET | `/api/grades/years/` | List academic years |
| GET | `/api/grades/` | Get grades (class + trimester) |
| POST | `/api/grades/bulk/` | Bulk save grades |
| GET | `/api/grades/results/` | Results with rankings |
| GET | `/api/grades/bulletin/:id/` | Student bulletin data |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats/` | Dashboard statistics |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/students/excel/` | Export students Excel |
| GET | `/api/reports/absences/excel/` | Export absences Excel |
| GET | `/api/reports/grades/excel/` | Export grades Excel |
| GET | `/api/reports/class-list/pdf/` | Export class list PDF |
| GET | `/api/reports/bulletin/pdf/:id/` | Export student bulletin PDF |
| GET | `/api/reports/class-bulletins/pdf/` | Export all class bulletins PDF |
| GET | `/api/reports/import/template/` | Download import template |
| POST | `/api/reports/import/preview/` | Preview import data |
| POST | `/api/reports/import/execute/` | Execute import |

---

## 🔑 Test Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123456` |
| Teacher | `teacher1` | `teacher123` |
| Secretary | `secretary1` | `secretary123` |

> Run `python manage.py create_test_users` to create teacher1 and secretary1.

---

## 💻 Development Workflow

### Backend Commands
```bash
# Activate venv
cd backend && venv\Scripts\activate

# Run server
python manage.py runserver

# Create migrations after model changes
python manage.py makemigrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Seed data
python manage.py seed_levels
python manage.py seed_grades
```

### Frontend Commands
```bash
cd frontend

# Development server (with hot reload)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

### Environment Variables

**Backend** (`backend/.env`):
```env
DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///db.sqlite3
```

---

## 🗺 Future Roadmap

- [ ] PostgreSQL deployment for production
- [ ] French PDF bulletin generation
- [ ] Email notifications for parents
- [ ] SMS integration for attendance alerts
- [ ] Student performance analytics over time
- [ ] Multi-school support
- [ ] Mobile responsive optimization
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Automated backups

---

## 📄 License

This project is private and built for **École Omar Ibn Al Khattab — Tanger**.

---

<div align="center">

**Built with ❤️ for education**

مدرسة عمر ابن الخطاب للتعليم الأصيل — طنجة

</div>

# Integrated Educational Institution Management System (IEMS)

A comprehensive, role-based educational institution management platform built with **Node.js, Express.js, MySQL, Sequelize ORM, EJS, and Bootstrap 5**.

## Features

- **Authentication & RBAC** — bcrypt password hashing, session auth, 18 predefined roles, granular module/action permissions, login history, audit logging, rate-limited login.
- **Dashboards** — role-specific dashboards for Super Admin, Institution Admin, Student, Lecturer, Finance, and a generic dashboard for all other roles.
- **Academic structure** — faculties, departments, programs, courses (+prerequisites), academic years, semesters, class groups, classrooms, course assignments.
- **Students & admissions** — student records, applicants, enrollment, course registration with program & prerequisite enforcement and capacity limits.
- **Timetable** — lecturer/room/student scheduling with automatic conflict detection.
- **Attendance** — course-session marking by lecturers, student self-view, per-course reports with percentages.
- **LMS** — learning materials upload/download, assignments with submissions, grading & feedback.
- **Examinations & results** — exam scheduling, marks entry, draft → verify → publish workflow, automatic grading (4.0 scale), CGPA, student transcripts view.
- **Finance** — fee structures, invoices, payments (auto-updates invoice status), scholarships.
- **Library** — categories, books with copy tracking, loans/returns with automatic availability updates and fines.
- **Hostel** — hostels, rooms, allocations, complaints.
- **HR** — positions, recruitment, leave requests, staff attendance, payroll with net-salary computation.
- **Labs** — laboratories, equipment inventory, equipment loans.
- **Communication** — announcements (with priority/scope), internal messaging, notifications.
- **Advanced** — internships, research projects, thesis submissions, graduation records with clearances, alumni, quality assurance evaluations.
- **Reports** — enrollment, academic performance (grade distribution chart via Chart.js), finance, operational, audit reports with print support.
- **System admin** — user management, role/permission editor, system settings, audit logs, login history.

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js 4 |
| Database | MySQL / MariaDB |
| ORM | Sequelize 6 |
| Templates | EJS + express-ejs-layouts |
| UI | Bootstrap 5 + Bootstrap Icons + Chart.js |
| Security | Helmet, bcryptjs, express-session, express-rate-limit, express-validator, multer |

## Project Structure

```
├── config/          # database, session, app config
├── controllers/     # auth, dashboard, module CRUD, ops, admin, reports
├── middleware/      # auth, roles, permissions, validation, uploads, logging, errors
├── models/          # Sequelize models + all associations (index.js)
├── routes/          # auth, dashboard, modules, ops, admin
├── services/        # notifications, payments, grading, academics
├── seeders/         # seed.js (roles, permissions, demo data)
├── utils/           # helpers, constants (grading scale, roles)
├── views/           # layouts, dashboards, crud (generic), module pages
└── public/          # css, js, uploads
```

## Installation

### Prerequisites
- Node.js 18+
- MySQL 8 / MariaDB 10.4+ running locally

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env with your DB credentials (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)

# 3. Create the database (or let the app create tables automatically)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS iems_db;"

# 4. Seed roles, permissions and demo data
npm run seed

# 5. Start the server
npm start
# or: npm run dev  (nodemon)
```

Open http://localhost:3000

## Demo Accounts (password: `password123`)

| Username | Role |
|---|---|
| `admin` | Super Administrator |
| `registrar` | Registrar |
| `finance` | Finance Officer |
| `librarian` | Librarian |
| `hr` | HR Officer |
| `exam` | Examination Officer |
| `lecturer` | Lecturer (linked to Jane Lecturer staff profile) |
| `student` | Student (linked to John Student, registered in CSC101) |

## Database

Tables are created/updated automatically via `sequelize.sync({ alter: true })` on startup and during seeding. All models, foreign keys, unique constraints and indexes are defined in `models/index.js`. Sensitive multi-step operations (payments, result publishing, attendance marking) run inside **Sequelize transactions**.

## Security

- Passwords hashed with bcrypt (cost 10)
- HTTP-only sessions (8h expiry), Helmet headers
- Role + permission middleware on every protected route
- Login rate limiting (20 attempts / 15 min)
- Server-side validation via express-validator
- SQL-injection safe via Sequelize parameterization
- File upload type/size restrictions (multer)
- Audit log of all mutating actions
- Soft deletes (`paranoid`) on all models to preserve history

## Business Rules Implemented

- Course registration enforces program restrictions, prerequisites, and enrollment limits
- Timetable creation/update rejects lecturer/room/student conflicts
- Exam results follow Draft → Verified → Published workflow; publishing notifies students
- Payments update invoice status (Unpaid → Partially Paid → Paid) automatically
- Library loans adjust `copiesAvailable` on borrow/return
- Payroll computes `netSalary = basic + allowances − deductions`
- Published results are protected by permission checks

## Testing

Manual smoke tests performed: login (all seeded roles), dashboard rendering, CRUD create/list/edit pages for every module, course registration, timetable conflict rejection, attendance marking, exam marks→verify→publish→student result visibility.

## License

MIT

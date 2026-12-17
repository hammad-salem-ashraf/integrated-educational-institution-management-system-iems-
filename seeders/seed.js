require('dotenv').config();
const bcrypt = require('bcryptjs');
const {
  sequelize, Role, Permission, User, UserRole, RolePermission,
  Faculty, Department, Program, Course, AcademicYear, Semester,
  Student, Staff, Classroom, Announcement, FeeStructure,
} = require('../models');
const { ROLES } = require('../utils/constants');

const MODULES = ['academics', 'students', 'admissions', 'registrations', 'staff', 'attendance', 'lms',
  'examinations', 'results', 'finance', 'library', 'hostel', 'hr', 'labs', 'communication',
  'internships', 'research', 'graduation', 'alumni', 'qa', 'reports', 'admin'];
const ACTIONS = ['create', 'read', 'update', 'delete', 'approve'];

// Which modules each role can access (simplified matrix)
const ROLE_MODULES = {
  'super-admin': MODULES,
  'institution-admin': MODULES.filter(m => m !== 'admin'),
  'registrar': ['students', 'admissions', 'registrations', 'academics', 'attendance', 'examinations', 'results', 'reports', 'communication'],
  'dean': ['academics', 'students', 'staff', 'attendance', 'examinations', 'results', 'lms', 'reports', 'communication', 'qa'],
  'hod': ['academics', 'students', 'staff', 'attendance', 'examinations', 'results', 'lms', 'reports', 'communication'],
  'lecturer': ['academics', 'attendance', 'lms', 'examinations', 'results', 'students', 'communication', 'reports'],
  'student': ['communication', 'lms', 'results'],
  'finance': ['finance', 'students', 'reports', 'communication'],
  'librarian': ['library', 'students', 'reports', 'communication'],
  'hr-officer': ['hr', 'staff', 'reports', 'communication'],
  'exam-officer': ['examinations', 'results', 'academics', 'students', 'reports', 'communication'],
  'hostel-manager': ['hostel', 'students', 'finance', 'reports', 'communication'],
  'lab-technician': ['labs', 'academics', 'reports', 'communication'],
  'storekeeper': ['labs', 'reports', 'communication'],
  'transport-officer': ['reports', 'communication'],
  'receptionist': ['students', 'communication', 'reports'],
  'career-officer': ['internships', 'students', 'alumni', 'reports', 'communication'],
  'qa-officer': ['qa', 'academics', 'reports', 'communication'],
};

async function seed() {
  await sequelize.authenticate();
  console.log('Connected. Syncing tables...');
  await sequelize.sync({ alter: true });

  // Roles
  const roleMap = {};
  for (const r of ROLES) {
    const [role] = await Role.findOrCreate({ where: { slug: r.slug }, defaults: r });
    roleMap[r.slug] = role;
  }
  console.log(`Roles: ${Object.keys(roleMap).length}`);

  // Permissions
  const permMap = {};
  for (const mod of MODULES) {
    for (const act of ACTIONS) {
      const [p] = await Permission.findOrCreate({
        where: { name: `${mod}:${act}` },
        defaults: { name: `${mod}:${act}`, module: mod, action: act },
      });
      permMap[`${mod}:${act}`] = p;
    }
  }
  // wildcard read for student self-service
  console.log(`Permissions: ${Object.keys(permMap).length}`);

  // Role -> permissions
  for (const [slug, role] of Object.entries(roleMap)) {
    const mods = ROLE_MODULES[slug] || [];
    const perms = [];
    mods.forEach(m => ACTIONS.forEach(a => { if (permMap[`${m}:${a}`]) perms.push(permMap[`${m}:${a}`]); }));
    await role.setPermissions(perms);
  }

  const hash = await bcrypt.hash('password123', 10);

  // Users
  async function makeUser(username, email, firstName, lastName, slug) {
    const [u] = await User.findOrCreate({
      where: { username },
      defaults: { username, email, firstName, lastName, password: hash, isActive: true },
    });
    await u.setRoles([roleMap[slug]]);
    return u;
  }

  await makeUser('admin', 'admin@iems.edu', 'Super', 'Admin', 'super-admin');
  await makeUser('registrar', 'registrar@iems.edu', 'Reg', 'Istrar', 'registrar');
  await makeUser('finance', 'finance@iems.edu', 'Fin', 'Officer', 'finance');
  await makeUser('librarian', 'lib@iems.edu', 'Lib', 'Rarian', 'librarian');
  await makeUser('hr', 'hr@iems.edu', 'HR', 'Officer', 'hr-officer');
  await makeUser('exam', 'exam@iems.edu', 'Exam', 'Officer', 'exam-officer');
  await makeUser('lecturer', 'lecturer@iems.edu', 'Jane', 'Lecturer', 'lecturer');
  await makeUser('student', 'student@iems.edu', 'John', 'Student', 'student');
  console.log('Users created (password: password123)');

  // Academic structure
  const [faculty] = await Faculty.findOrCreate({ where: { code: 'SCI' }, defaults: { name: 'Faculty of Science', code: 'SCI', description: 'Computing and sciences' } });
  const [dept] = await Department.findOrCreate({ where: { code: 'CSC' }, defaults: { name: 'Computer Science', code: 'CSC', facultyId: faculty.id } });
  const [program] = await Program.findOrCreate({ where: { code: 'BSC-CS' }, defaults: { name: 'BSc Computer Science', code: 'BSC-CS', degreeLevel: 'Bachelor', durationYears: 4, departmentId: dept.id } });
  const [program2] = await Program.findOrCreate({ where: { code: 'BSC-IT' }, defaults: { name: 'BSc Information Technology', code: 'BSC-IT', degreeLevel: 'Bachelor', durationYears: 3, departmentId: dept.id } });

  const [year] = await AcademicYear.findOrCreate({ where: { name: '2025/2026' }, defaults: { name: '2025/2026', startDate: '2025-09-01', endDate: '2026-06-30', isCurrent: true } });
  const [sem1] = await Semester.findOrCreate({ where: { name: 'Semester 1', academicYearId: year.id }, defaults: { name: 'Semester 1', academicYearId: year.id, sequence: 1, startDate: '2025-09-01', endDate: '2026-01-31', isCurrent: true } });
  await Semester.findOrCreate({ where: { name: 'Semester 2', academicYearId: year.id }, defaults: { name: 'Semester 2', academicYearId: year.id, sequence: 2, startDate: '2026-02-01', endDate: '2026-06-30' } });

  const courseDefs = [
    ['CSC101', 'Introduction to Programming', 3, 1], ['CSC102', 'Discrete Mathematics', 3, 1],
    ['CSC103', 'Computer Architecture', 3, 2], ['CSC104', 'Database Systems', 3, 2],
    ['CSC105', 'Data Structures', 4, 3], ['CSC106', 'Operating Systems', 3, 3],
  ];
  for (const [code, title, credits, sem] of courseDefs) {
    await Course.findOrCreate({ where: { code }, defaults: { code, title, creditUnits: credits, semester: sem, departmentId: dept.id, programId: program.id, enrollmentLimit: 60 } });
  }

  await Classroom.findOrCreate({ where: { name: 'LT1' }, defaults: { name: 'LT1', building: 'Main Block', capacity: 80, type: 'Lecture' } });
  await Classroom.findOrCreate({ where: { name: 'Lab1' }, defaults: { name: 'Lab1', building: 'Science Block', capacity: 30, type: 'Lab' } });

  // Demo student linked to student user
  const studentUser = await User.findOne({ where: { username: 'student' } });
  const [stu] = await Student.findOrCreate({
    where: { studentNumber: 'IEMS/STU/2025/0001' },
    defaults: { studentNumber: 'IEMS/STU/2025/0001', userId: studentUser.id, firstName: 'John', lastName: 'Student', gender: 'Male', email: 'student@iems.edu', programId: program.id, departmentId: dept.id, status: 'Active', admissionDate: '2025-09-01', currentYear: 1, currentSemester: 1 },
  });

  // Demo staff linked to lecturer user
  const lecUser = await User.findOne({ where: { username: 'lecturer' } });
  const [staff] = await Staff.findOrCreate({
    where: { staffNumber: 'IEMS/STA/2025/0001' },
    defaults: { staffNumber: 'IEMS/STA/2025/0001', userId: lecUser.id, firstName: 'Jane', lastName: 'Lecturer', email: 'lecturer@iems.edu', departmentId: dept.id, facultyId: faculty.id, position: 'Lecturer', employmentType: 'Full-time', hireDate: '2024-01-15', status: 'Active' },
  });
  const csc101 = await Course.findOne({ where: { code: 'CSC101' } });
  if (csc101) {
    const { CourseAssignment } = require('../models');
    await CourseAssignment.findOrCreate({ where: { courseId: csc101.id, staffId: staff.id, semesterId: sem1.id }, defaults: { courseId: csc101.id, staffId: staff.id, semesterId: sem1.id, academicYearId: year.id } });
    const { CourseRegistration } = require('../models');
    await CourseRegistration.findOrCreate({ where: { studentId: stu.id, courseId: csc101.id, academicYearId: year.id, semesterId: sem1.id }, defaults: { studentId: stu.id, courseId: csc101.id, academicYearId: year.id, semesterId: sem1.id, status: 'Registered' } });
  }

  await FeeStructure.findOrCreate({
    where: { name: 'Tuition Fee — BSc (per semester)' },
    defaults: { name: 'Tuition Fee — BSc (per semester)', programId: program.id, academicYearId: year.id, semesterId: sem1.id, amount: 1500.00, feeType: 'Tuition', isActive: true },
  });

  await Announcement.findOrCreate({
    where: { title: 'Welcome to IEMS' },
    defaults: { title: 'Welcome to IEMS', body: 'The Integrated Educational Institution Management System is now live. Please update your profiles and check announcements regularly.', scope: 'Institution', priority: 'Important' },
  });

  console.log('Seed complete.');
  console.log('Login: admin / password123 (also: registrar, finance, librarian, hr, exam, lecturer, student)');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });

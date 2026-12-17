const { DataTypes, Op } = require('sequelize');
const sequelize = require('../config/database');

// ---------- Core / Auth ----------

const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  description: DataTypes.STRING(255),
});

const Permission = sequelize.define('Permission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  module: { type: DataTypes.STRING(50), allowNull: false },
  action: { type: DataTypes.STRING(30), allowNull: false }, // create|read|update|delete|approve|view
});

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(120), allowNull: false, unique: true, validate: { isEmail: true } },
  password: { type: DataTypes.STRING(255), allowNull: false },
  firstName: { type: DataTypes.STRING(60), allowNull: false },
  lastName: { type: DataTypes.STRING(60), allowNull: false },
  phone: DataTypes.STRING(30),
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  lastLoginAt: DataTypes.DATE,
  failedLoginAttempts: { type: DataTypes.INTEGER, defaultValue: 0 },
  resetToken: DataTypes.STRING(64),
  resetTokenExpires: DataTypes.DATE,
});

const UserRole = sequelize.define('UserRole', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
}, { timestamps: false });

const RolePermission = sequelize.define('RolePermission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
}, { timestamps: false });

const LoginHistory = sequelize.define('LoginHistory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  ipAddress: DataTypes.STRING(45),
  userAgent: DataTypes.TEXT,
  success: { type: DataTypes.BOOLEAN, defaultValue: false },
  loginAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: DataTypes.INTEGER,
  username: DataTypes.STRING(60),
  action: { type: DataTypes.STRING(50), allowNull: false }, // create|update|delete|login|approve
  module: DataTypes.STRING(60),
  recordId: DataTypes.STRING(60),
  details: DataTypes.TEXT,
});

const SystemSetting = sequelize.define('SystemSetting', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  key: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  value: DataTypes.TEXT,
  group: { type: DataTypes.STRING(40), defaultValue: 'general' },
});

// ---------- Academic structure ----------

const Faculty = sequelize.define('Faculty', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  description: DataTypes.TEXT,
  headId: DataTypes.INTEGER, // staff/user id of dean
});

const Department = sequelize.define('Department', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  facultyId: { type: DataTypes.INTEGER, allowNull: false },
  description: DataTypes.TEXT,
  headId: DataTypes.INTEGER,
});

const Program = sequelize.define('Program', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  degreeLevel: { type: DataTypes.STRING(30), defaultValue: 'Bachelor' }, // Bachelor|Diploma|Master|Certificate
  durationYears: DataTypes.INTEGER,
  departmentId: { type: DataTypes.INTEGER, allowNull: false },
  description: DataTypes.TEXT,
});

const Course = sequelize.define('Course', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: DataTypes.TEXT,
  creditUnits: { type: DataTypes.DECIMAL(4, 1), defaultValue: 3 },
  semester: DataTypes.INTEGER, // recommended semester 1..8
  departmentId: DataTypes.INTEGER,
  programId: DataTypes.INTEGER, // optional restrict
  enrollmentLimit: { type: DataTypes.INTEGER, defaultValue: 60 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});

const CoursePrerequisite = sequelize.define('CoursePrerequisite', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  prerequisiteId: { type: DataTypes.INTEGER, allowNull: false },
}, { timestamps: false });

const AcademicYear = sequelize.define('AcademicYear', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(20), allowNull: false, unique: true }, // e.g. 2025/2026
  startDate: DataTypes.DATEONLY,
  endDate: DataTypes.DATEONLY,
  isCurrent: { type: DataTypes.BOOLEAN, defaultValue: false },
});

const Semester = sequelize.define('Semester', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(40), allowNull: false }, // e.g. Semester 1
  academicYearId: { type: DataTypes.INTEGER, allowNull: false },
  sequence: DataTypes.INTEGER, // 1..2
  startDate: DataTypes.DATEONLY,
  endDate: DataTypes.DATEONLY,
  isCurrent: { type: DataTypes.BOOLEAN, defaultValue: false },
});

const ClassGroup = sequelize.define('ClassGroup', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(80), allowNull: false },
  programId: { type: DataTypes.INTEGER },
  academicYearId: { type: DataTypes.INTEGER },
  semesterId: { type: DataTypes.INTEGER },
});

const Classroom = sequelize.define('Classroom', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  building: DataTypes.STRING(80),
  capacity: { type: DataTypes.INTEGER, defaultValue: 40 },
  type: { type: DataTypes.STRING(30), defaultValue: 'Lecture' }, // Lecture|Lab|Seminar
});

// ---------- People ----------

const Student = sequelize.define('Student', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentNumber: { type: DataTypes.STRING(30), allowNull: false, unique: true },
  userId: { type: DataTypes.INTEGER },
  firstName: { type: DataTypes.STRING(60), allowNull: false },
  lastName: { type: DataTypes.STRING(60), allowNull: false },
  gender: DataTypes.STRING(10),
  dateOfBirth: DataTypes.DATEONLY,
  email: DataTypes.STRING(120),
  phone: DataTypes.STRING(30),
  address: DataTypes.TEXT,
  programId: { type: DataTypes.INTEGER },
  departmentId: { type: DataTypes.INTEGER },
  currentYear: { type: DataTypes.INTEGER, defaultValue: 1 },
  currentSemester: { type: DataTypes.INTEGER, defaultValue: 1 },
  status: { type: DataTypes.STRING(30), defaultValue: 'Active' }, // Active|Suspended|Withdrawn|Graduated|Deceased
  admissionDate: DataTypes.DATEONLY,
  guardianName: DataTypes.STRING(120),
  guardianPhone: DataTypes.STRING(30),
});

const Applicant = sequelize.define('Applicant', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  applicationNumber: { type: DataTypes.STRING(30), allowNull: false, unique: true },
  firstName: DataTypes.STRING(60),
  lastName: DataTypes.STRING(60),
  email: DataTypes.STRING(120),
  phone: DataTypes.STRING(30),
  gender: DataTypes.STRING(10),
  dateOfBirth: DataTypes.DATEONLY,
  programId: DataTypes.INTEGER,
  academicYearId: DataTypes.INTEGER,
  previousSchool: DataTypes.STRING(150),
  status: { type: DataTypes.STRING(30), defaultValue: 'Submitted' }, // Submitted|Under Review|Approved|Rejected|Enrolled
  reviewedBy: DataTypes.INTEGER,
  reviewNotes: DataTypes.TEXT,
});

const Staff = sequelize.define('Staff', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  staffNumber: { type: DataTypes.STRING(30), allowNull: false, unique: true },
  userId: { type: DataTypes.INTEGER },
  firstName: { type: DataTypes.STRING(60), allowNull: false },
  lastName: { type: DataTypes.STRING(60), allowNull: false },
  email: DataTypes.STRING(120),
  phone: DataTypes.STRING(30),
  gender: DataTypes.STRING(10),
  departmentId: DataTypes.INTEGER,
  facultyId: DataTypes.INTEGER,
  position: DataTypes.STRING(100), // Lecturer|HR Officer|...
  employmentType: { type: DataTypes.STRING(30), defaultValue: 'Full-time' },
  hireDate: DataTypes.DATEONLY,
  status: { type: DataTypes.STRING(30), defaultValue: 'Active' },
  qualifications: DataTypes.TEXT,
});

// ---------- Academic operations ----------

const CourseAssignment = sequelize.define('CourseAssignment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  staffId: { type: DataTypes.INTEGER, allowNull: false }, // lecturer
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  classGroupId: DataTypes.INTEGER,
});

const Enrollment = sequelize.define('Enrollment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  academicYearId: { type: DataTypes.INTEGER, allowNull: false },
  semesterId: { type: DataTypes.INTEGER, allowNull: false },
  programId: DataTypes.INTEGER,
  status: { type: DataTypes.STRING(30), defaultValue: 'Registered' },
});

const CourseRegistration = sequelize.define('CourseRegistration', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  status: { type: DataTypes.STRING(30), defaultValue: 'Registered' }, // Registered|Dropped|Completed
  grade: DataTypes.STRING(5),
  score: DataTypes.DECIMAL(6, 2),
  registeredAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

const Timetable = sequelize.define('Timetable', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER },
  staffId: DataTypes.INTEGER, // lecturer
  studentId: DataTypes.INTEGER, // optional student-specific
  classroomId: DataTypes.INTEGER,
  dayOfWeek: { type: DataTypes.INTEGER, allowNull: false }, // 1=Mon..7=Sun
  startTime: { type: DataTypes.TIME, allowNull: false },
  endTime: { type: DataTypes.TIME, allowNull: false },
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  type: { type: DataTypes.STRING(20), defaultValue: 'Lecture' },
});

const Attendance = sequelize.define('Attendance', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  courseId: { type: DataTypes.INTEGER },
  courseAssignmentId: DataTypes.INTEGER,
  date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.STRING(20), defaultValue: 'Present' }, // Present|Absent|Late|Excused
  markedBy: DataTypes.INTEGER,
  remarks: DataTypes.STRING(255),
}, { indexes: [{ unique: true, fields: ['student_id','course_id','date'] }] });

const Assignment = sequelize.define('Assignment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: DataTypes.TEXT,
  instructions: DataTypes.TEXT,
  maxScore: { type: DataTypes.DECIMAL(6, 2), defaultValue: 100 },
  dueDate: DataTypes.DATE,
  createdBy: DataTypes.INTEGER,
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true },
});

const AssignmentSubmission = sequelize.define('AssignmentSubmission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  assignmentId: { type: DataTypes.INTEGER, allowNull: false },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  filePath: DataTypes.STRING(255),
  textAnswer: DataTypes.TEXT,
  submittedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  score: DataTypes.DECIMAL(6, 2),
  feedback: DataTypes.TEXT,
  status: { type: DataTypes.STRING(30), defaultValue: 'Submitted' }, // Submitted|Graded|Late
});

const Material = sequelize.define('Material', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: DataTypes.TEXT,
  filePath: DataTypes.STRING(255),
  type: { type: DataTypes.STRING(30), defaultValue: 'Document' }, // Document|Video|Link
  uploadedBy: DataTypes.INTEGER,
});

const Examination = sequelize.define('Examination', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(150), allowNull: false },
  type: { type: DataTypes.STRING(30), defaultValue: 'Final' }, // CA|Midterm|Final|Practical
  examDate: DataTypes.DATEONLY,
  startTime: DataTypes.TIME,
  endTime: DataTypes.TIME,
  roomId: DataTypes.INTEGER,
  invigilatorId: DataTypes.INTEGER,
  maxScore: { type: DataTypes.DECIMAL(6, 2), defaultValue: 100 },
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
});

const ExamResult = sequelize.define('ExamResult', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  examinationId: { type: DataTypes.INTEGER, allowNull: false },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  marksObtained: DataTypes.DECIMAL(6, 2),
  grade: DataTypes.STRING(5),
  status: { type: DataTypes.STRING(30), defaultValue: 'Draft' }, // Draft|Verified|Published
  enteredBy: DataTypes.INTEGER,
  verifiedBy: DataTypes.INTEGER,
}, { indexes: [{ unique: true, fields: ['examination_id','student_id'] }] });

const Result = sequelize.define('Result', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  courseId: { type: DataTypes.INTEGER, allowNull: false },
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  caScore: DataTypes.DECIMAL(6, 2),
  examScore: DataTypes.DECIMAL(6, 2),
  totalScore: DataTypes.DECIMAL(6, 2),
  grade: DataTypes.STRING(5),
  gradePoint: DataTypes.DECIMAL(4, 2),
  creditUnits: DataTypes.DECIMAL(4, 1),
  status: { type: DataTypes.STRING(30), defaultValue: 'Draft' }, // Draft|Approved|Published
  approvedBy: DataTypes.INTEGER,
});

const Transcript = sequelize.define('Transcript', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  cgpa: DataTypes.DECIMAL(4, 2),
  generatedBy: DataTypes.INTEGER,
  generatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

// ---------- Finance ----------

const FeeStructure = sequelize.define('FeeStructure', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  programId: DataTypes.INTEGER, // null = all programs
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  feeType: { type: DataTypes.STRING(40), defaultValue: 'Tuition' }, // Tuition|Registration|Lab|Library|Hostel
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
});

const Invoice = sequelize.define('Invoice', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  invoiceNumber: { type: DataTypes.STRING(40), allowNull: false, unique: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  feeStructureId: DataTypes.INTEGER,
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  discount: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  status: { type: DataTypes.STRING(30), defaultValue: 'Unpaid' }, // Unpaid|Partially Paid|Paid|Cancelled
  dueDate: DataTypes.DATEONLY,
  issuedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  invoiceId: { type: DataTypes.INTEGER },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  method: { type: DataTypes.STRING(40), defaultValue: 'Cash' }, // Cash|Bank|Mobile|Card
  reference: DataTypes.STRING(80),
  paidAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  receivedBy: DataTypes.INTEGER,
  status: { type: DataTypes.STRING(30), defaultValue: 'Completed' },
});

const Scholarship = sequelize.define('Scholarship', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  description: DataTypes.TEXT,
  amount: DataTypes.DECIMAL(12, 2),
  coverage: DataTypes.STRING(60), // Full|Partial|Percentage
  academicYearId: DataTypes.INTEGER,
});

const StudentScholarship = sequelize.define('StudentScholarship', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  scholarshipId: { type: DataTypes.INTEGER, allowNull: false },
  status: { type: DataTypes.STRING(30), defaultValue: 'Active' },
  awardedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { timestamps: false });

// ---------- Library ----------

const BookCategory = sequelize.define('BookCategory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  description: DataTypes.STRING(255),
});

const LibraryBook = sequelize.define('LibraryBook', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  author: DataTypes.STRING(150),
  publisher: DataTypes.STRING(120),
  isbn: { type: DataTypes.STRING(30), unique: true },
  categoryId: DataTypes.INTEGER,
  copiesTotal: { type: DataTypes.INTEGER, defaultValue: 1 },
  copiesAvailable: { type: DataTypes.INTEGER, defaultValue: 1 },
  shelfLocation: DataTypes.STRING(60),
});

const BookLoan = sequelize.define('BookLoan', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bookId: { type: DataTypes.INTEGER, allowNull: false },
  studentId: DataTypes.INTEGER,
  staffId: DataTypes.INTEGER,
  borrowedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  dueDate: DataTypes.DATEONLY,
  returnedAt: DataTypes.DATE,
  status: { type: DataTypes.STRING(20), defaultValue: 'Borrowed' }, // Borrowed|Returned|Overdue|Reserved
  fine: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
});

// ---------- Hostel ----------

const Hostel = sequelize.define('Hostel', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  type: { type: DataTypes.STRING(30), defaultValue: 'Male' }, // Male|Female|Mixed
  address: DataTypes.STRING(200),
});

const Room = sequelize.define('Room', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  hostelId: { type: DataTypes.INTEGER, allowNull: false },
  roomNumber: { type: DataTypes.STRING(30), allowNull: false },
  capacity: { type: DataTypes.INTEGER, defaultValue: 4 },
  occupied: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { indexes: [{ unique: true, fields: ['hostel_id','room_number'] }] });

const Accommodation = sequelize.define('Accommodation', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  roomId: { type: DataTypes.INTEGER, allowNull: false },
  checkIn: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  checkOut: DataTypes.DATE,
  status: { type: DataTypes.STRING(30), defaultValue: 'Active' }, // Active|Transferred|Checked Out
  monthlyFee: DataTypes.DECIMAL(10, 2),
});

const HostelComplaint = sequelize.define('HostelComplaint', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  accommodationId: DataTypes.INTEGER,
  type: { type: DataTypes.STRING(50), defaultValue: 'Maintenance' },
  description: DataTypes.TEXT,
  status: { type: DataTypes.STRING(30), defaultValue: 'Open' }, // Open|In Progress|Resolved
});

// ---------- HR ----------

const JobPosition = sequelize.define('JobPosition', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(120), allowNull: false },
  departmentId: DataTypes.INTEGER,
  description: DataTypes.TEXT,
});

const Recruitment = sequelize.define('Recruitment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  positionId: DataTypes.INTEGER,
  title: { type: DataTypes.STRING(150), allowNull: false },
  description: DataTypes.TEXT,
  status: { type: DataTypes.STRING(30), defaultValue: 'Open' }, // Open|Closed|Filled
  closingDate: DataTypes.DATEONLY,
});

const LeaveRequest = sequelize.define('LeaveRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  staffId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.STRING(30), defaultValue: 'Annual' }, // Annual|Sick|Maternity|Unpaid
  startDate: { type: DataTypes.DATEONLY, allowNull: false },
  endDate: { type: DataTypes.DATEONLY, allowNull: false },
  reason: DataTypes.TEXT,
  status: { type: DataTypes.STRING(30), defaultValue: 'Pending' }, // Pending|Approved|Rejected
  approvedBy: DataTypes.INTEGER,
});

const StaffAttendance = sequelize.define('StaffAttendance', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  staffId: { type: DataTypes.INTEGER, allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  checkIn: DataTypes.TIME,
  checkOut: DataTypes.TIME,
  status: { type: DataTypes.STRING(20), defaultValue: 'Present' },
}, { indexes: [{ unique: true, fields: ['staff_id','date'] }] });

const Payroll = sequelize.define('Payroll', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  staffId: { type: DataTypes.INTEGER, allowNull: false },
  month: DataTypes.INTEGER,
  year: DataTypes.INTEGER,
  basicSalary: DataTypes.DECIMAL(12, 2),
  allowances: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  deductions: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  netSalary: DataTypes.DECIMAL(12, 2),
  status: { type: DataTypes.STRING(30), defaultValue: 'Pending' }, // Pending|Paid
});

// ---------- Labs ----------

const Laboratory = sequelize.define('Laboratory', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  code: { type: DataTypes.STRING(20), unique: true },
  departmentId: DataTypes.INTEGER,
  capacity: DataTypes.INTEGER,
  location: DataTypes.STRING(100),
});

const Equipment = sequelize.define('Equipment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  code: { type: DataTypes.STRING(30), unique: true },
  category: DataTypes.STRING(60),
  laboratoryId: DataTypes.INTEGER,
  purchaseDate: DataTypes.DATEONLY,
  status: { type: DataTypes.STRING(30), defaultValue: 'Available' }, // Available|In Use|Maintenance|Damaged
});

const EquipmentLoan = sequelize.define('EquipmentLoan', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  equipmentId: { type: DataTypes.INTEGER, allowNull: false },
  borrowedBy: DataTypes.INTEGER, // staffId or studentId
  borrowerType: { type: DataTypes.STRING(20), defaultValue: 'Staff' },
  borrowedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  dueDate: DataTypes.DATEONLY,
  returnedAt: DataTypes.DATE,
  status: { type: DataTypes.STRING(20), defaultValue: 'Borrowed' },
});

// ---------- Communication ----------

const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(150), allowNull: false },
  message: DataTypes.TEXT,
  type: { type: DataTypes.STRING(30), defaultValue: 'info' }, // info|success|warning|danger
  link: DataTypes.STRING(255),
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { indexes: [{ fields: ['user_id','is_read'] }] });

const Announcement = sequelize.define('Announcement', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  body: DataTypes.TEXT,
  scope: { type: DataTypes.STRING(30), defaultValue: 'Institution' }, // Institution|Faculty|Department|Course
  scopeId: DataTypes.INTEGER,
  priority: { type: DataTypes.STRING(20), defaultValue: 'Normal' }, // Normal|Important|Urgent
  publishedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  expiresAt: DataTypes.DATE,
  createdBy: DataTypes.INTEGER,
});

const Message = sequelize.define('Message', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  senderId: { type: DataTypes.INTEGER, allowNull: false },
  receiverId: { type: DataTypes.INTEGER, allowNull: false },
  subject: DataTypes.STRING(150),
  body: { type: DataTypes.TEXT, allowNull: false },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  sentAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

// ---------- Advanced ----------

const Internship = sequelize.define('Internship', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  organization: { type: DataTypes.STRING(150), allowNull: false },
  position: DataTypes.STRING(120),
  supervisor: DataTypes.STRING(120),
  startDate: DataTypes.DATEONLY,
  endDate: DataTypes.DATEONLY,
  status: { type: DataTypes.STRING(30), defaultValue: 'Pending' }, // Pending|Active|Completed|Rejected
  evaluation: DataTypes.TEXT,
  grade: DataTypes.STRING(5),
});

const ResearchProject = sequelize.define('ResearchProject', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  description: DataTypes.TEXT,
  studentId: DataTypes.INTEGER,
  staffId: DataTypes.INTEGER, // supervisor
  departmentId: DataTypes.INTEGER,
  status: { type: DataTypes.STRING(30), defaultValue: 'Proposed' }, // Proposed|Approved|In Progress|Completed|Defended
  startDate: DataTypes.DATEONLY,
  endDate: DataTypes.DATEONLY,
});

const ThesisSubmission = sequelize.define('ThesisSubmission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  researchProjectId: { type: DataTypes.INTEGER, allowNull: false },
  studentId: { type: DataTypes.INTEGER, allowNull: false },
  submissionType: { type: DataTypes.STRING(30), defaultValue: 'Proposal' }, // Proposal|Draft|Final|Defense
  filePath: DataTypes.STRING(255),
  feedback: DataTypes.TEXT,
  submittedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  status: { type: DataTypes.STRING(30), defaultValue: 'Submitted' }, // Submitted|Under Review|Approved|Corrections Required
});

const GraduationRecord = sequelize.define('GraduationRecord', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  programId: DataTypes.INTEGER,
  academicYearId: DataTypes.INTEGER,
  graduationDate: DataTypes.DATEONLY,
  degreeClassification: DataTypes.STRING(40), // First Class|Second Class Upper|...
  status: { type: DataTypes.STRING(30), defaultValue: 'Pending' }, // Pending|Eligible|Graduated
  clearanceAcademic: { type: DataTypes.BOOLEAN, defaultValue: false },
  clearanceFinancial: { type: DataTypes.BOOLEAN, defaultValue: false },
  clearanceLibrary: { type: DataTypes.BOOLEAN, defaultValue: false },
});

const Alumni = sequelize.define('Alumni', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  studentId: { type: DataTypes.INTEGER },
  firstName: DataTypes.STRING(60),
  lastName: DataTypes.STRING(60),
  email: DataTypes.STRING(120),
  phone: DataTypes.STRING(30),
  programId: DataTypes.INTEGER,
  graduationYear: DataTypes.INTEGER,
  currentEmployer: DataTypes.STRING(150),
  currentPosition: DataTypes.STRING(120),
});

const QualityEvaluation = sequelize.define('QualityEvaluation', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  targetType: { type: DataTypes.STRING(30), allowNull: false }, // Course|Lecturer|Program|Department
  targetId: { type: DataTypes.INTEGER, allowNull: false },
  studentId: DataTypes.INTEGER,
  rating: { type: DataTypes.INTEGER, validate: { min: 1, max: 5 } },
  comments: DataTypes.TEXT,
  academicYearId: DataTypes.INTEGER,
  semesterId: DataTypes.INTEGER,
});

// ---------- Associations ----------

User.belongsToMany(Role, { through: UserRole, foreignKey: 'userId' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'roleId' });
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'roleId' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permissionId' });
LoginHistory.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(LoginHistory, { foreignKey: 'userId' });

Faculty.hasMany(Department, { foreignKey: 'facultyId' });
Department.belongsTo(Faculty, { foreignKey: 'facultyId' });
Faculty.hasMany(Staff, { foreignKey: 'facultyId' });
Department.hasMany(Staff, { foreignKey: 'departmentId' });
Staff.belongsTo(Department, { foreignKey: 'departmentId' });
Department.hasMany(Program, { foreignKey: 'departmentId' });
Program.belongsTo(Department, { foreignKey: 'departmentId' });
Program.hasMany(Course, { foreignKey: 'programId' });
Course.belongsTo(Program, { foreignKey: 'programId' });
Department.hasMany(Course, { foreignKey: 'departmentId' });
Course.belongsTo(Department, { foreignKey: 'departmentId' });

Course.belongsToMany(Course, { through: CoursePrerequisite, as: 'prerequisites', foreignKey: 'courseId', otherKey: 'prerequisiteId' });
Course.belongsToMany(Course, { through: CoursePrerequisite, as: 'dependents', foreignKey: 'prerequisiteId', otherKey: 'courseId' });

Semester.belongsTo(AcademicYear, { foreignKey: 'academicYearId' });
AcademicYear.hasMany(Semester, { foreignKey: 'academicYearId' });

Program.hasMany(Student, { foreignKey: 'programId' });
Student.belongsTo(Program, { foreignKey: 'programId' });
Department.hasMany(Student, { foreignKey: 'departmentId' });
Student.belongsTo(Department, { foreignKey: 'departmentId' });
Program.hasMany(Applicant, { foreignKey: 'programId' });
Applicant.belongsTo(Program, { foreignKey: 'programId' });

Student.hasMany(Enrollment, { foreignKey: 'studentId' });
Enrollment.belongsTo(Student, { foreignKey: 'studentId' });
Enrollment.belongsTo(AcademicYear, { foreignKey: 'academicYearId' });
Enrollment.belongsTo(Semester, { foreignKey: 'semesterId' });

Student.hasMany(CourseRegistration, { foreignKey: 'studentId' });
CourseRegistration.belongsTo(Student, { foreignKey: 'studentId' });
CourseRegistration.belongsTo(Course, { foreignKey: 'courseId' });
Course.hasMany(CourseRegistration, { foreignKey: 'courseId' });

Staff.hasMany(CourseAssignment, { foreignKey: 'staffId' });
CourseAssignment.belongsTo(Staff, { foreignKey: 'staffId' });
CourseAssignment.belongsTo(Course, { foreignKey: 'courseId' });
CourseAssignment.belongsTo(Semester, { foreignKey: 'semesterId' });
CourseAssignment.belongsTo(AcademicYear, { foreignKey: 'academicYearId' });
CourseAssignment.belongsTo(ClassGroup, { foreignKey: 'classGroupId' });
Course.hasMany(CourseAssignment, { foreignKey: 'courseId' });

Course.hasMany(Timetable, { foreignKey: 'courseId' });
Staff.hasMany(Timetable, { foreignKey: 'staffId' });
Classroom.hasMany(Timetable, { foreignKey: 'classroomId' });
Timetable.belongsTo(Course, { foreignKey: 'courseId' });
Timetable.belongsTo(Staff, { foreignKey: 'staffId' });
Timetable.belongsTo(Classroom, { foreignKey: 'classroomId' });

Student.hasMany(Attendance, { foreignKey: 'studentId' });
Attendance.belongsTo(Student, { foreignKey: 'studentId' });
Course.hasMany(Attendance, { foreignKey: 'courseId' });
Attendance.belongsTo(Course, { foreignKey: 'courseId' });

Course.hasMany(Assignment, { foreignKey: 'courseId' });
Assignment.belongsTo(Course, { foreignKey: 'courseId' });
Course.hasMany(Material, { foreignKey: 'courseId' });
Material.belongsTo(Course, { foreignKey: 'courseId' });
Assignment.hasMany(AssignmentSubmission, { foreignKey: 'assignmentId' });
AssignmentSubmission.belongsTo(Assignment, { foreignKey: 'assignmentId' });
AssignmentSubmission.belongsTo(Student, { foreignKey: 'studentId' });

Course.hasMany(Material, { foreignKey: 'courseId' });
Course.hasMany(Examination, { foreignKey: 'courseId' });
Examination.belongsTo(Course, { foreignKey: 'courseId' });
Examination.hasMany(ExamResult, { foreignKey: 'examinationId' });
ExamResult.belongsTo(Examination, { foreignKey: 'examinationId' });
ExamResult.belongsTo(Student, { foreignKey: 'studentId' });
Student.hasMany(Result, { foreignKey: 'studentId' });
Result.belongsTo(Student, { foreignKey: 'studentId' });
Result.belongsTo(Course, { foreignKey: 'courseId' });
Course.hasMany(Result, { foreignKey: 'courseId' });
Student.hasMany(Transcript, { foreignKey: 'studentId' });

Student.hasMany(Invoice, { foreignKey: 'studentId' });
Invoice.belongsTo(Student, { foreignKey: 'studentId' });
FeeStructure.hasMany(Invoice, { foreignKey: 'feeStructureId' });
FeeStructure.belongsTo(Program, { foreignKey: 'programId' });
Program.hasMany(FeeStructure, { foreignKey: 'programId' });
Invoice.hasMany(Payment, { foreignKey: 'invoiceId' });
Payment.belongsTo(Invoice, { foreignKey: 'invoiceId' });
Payment.belongsTo(Student, { foreignKey: 'studentId' });
Student.hasMany(Payment, { foreignKey: 'studentId' });

BookCategory.hasMany(LibraryBook, { foreignKey: 'categoryId' });
LibraryBook.belongsTo(BookCategory, { foreignKey: 'categoryId' });
LibraryBook.hasMany(BookLoan, { foreignKey: 'bookId' });
BookLoan.belongsTo(LibraryBook, { foreignKey: 'bookId' });
BookLoan.belongsTo(Student, { foreignKey: 'studentId' });
BookLoan.belongsTo(Staff, { foreignKey: 'staffId' });

Hostel.hasMany(Room, { foreignKey: 'hostelId' });
Room.belongsTo(Hostel, { foreignKey: 'hostelId' });
Room.hasMany(Accommodation, { foreignKey: 'roomId' });
Accommodation.belongsTo(Room, { foreignKey: 'roomId' });
Student.hasMany(Accommodation, { foreignKey: 'studentId' });
Accommodation.belongsTo(Student, { foreignKey: 'studentId' });
Student.hasMany(HostelComplaint, { foreignKey: 'studentId' });
HostelComplaint.belongsTo(Student, { foreignKey: 'studentId' });

Staff.hasMany(LeaveRequest, { foreignKey: 'staffId' });
LeaveRequest.belongsTo(Staff, { foreignKey: 'staffId' });
Staff.hasMany(StaffAttendance, { foreignKey: 'staffId' });
StaffAttendance.belongsTo(Staff, { foreignKey: 'staffId' });
Staff.hasMany(Payroll, { foreignKey: 'staffId' });
Payroll.belongsTo(Staff, { foreignKey: 'staffId' });
JobPosition.hasMany(Recruitment, { foreignKey: 'positionId' });
Recruitment.belongsTo(JobPosition, { foreignKey: 'positionId' });

Laboratory.hasMany(Equipment, { foreignKey: 'laboratoryId' });
Equipment.belongsTo(Laboratory, { foreignKey: 'laboratoryId' });
Equipment.hasMany(EquipmentLoan, { foreignKey: 'equipmentId' });
EquipmentLoan.belongsTo(Equipment, { foreignKey: 'equipmentId' });

User.hasMany(Notification, { foreignKey: 'userId' });
Notification.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

Student.hasMany(Internship, { foreignKey: 'studentId' });
Internship.belongsTo(Student, { foreignKey: 'studentId' });
ResearchProject.belongsTo(Student, { foreignKey: 'studentId' });
ResearchProject.hasMany(ThesisSubmission, { foreignKey: 'researchProjectId' });
ThesisSubmission.belongsTo(ResearchProject, { foreignKey: 'researchProjectId' });
ThesisSubmission.belongsTo(Student, { foreignKey: 'studentId' });
GraduationRecord.belongsTo(Student, { foreignKey: 'studentId' });
Student.hasOne(GraduationRecord, { foreignKey: 'studentId' });
Alumni.belongsTo(Student, { foreignKey: 'studentId' });

const models = {
  sequelize, Op,
  Role, Permission, User, UserRole, RolePermission, LoginHistory, AuditLog, SystemSetting,
  Faculty, Department, Program, Course, CoursePrerequisite, AcademicYear, Semester, ClassGroup, Classroom,
  Student, Applicant, Staff, CourseAssignment, Enrollment, CourseRegistration, Timetable, Attendance,
  Assignment, AssignmentSubmission, Material, Examination, ExamResult, Result, Transcript,
  FeeStructure, Invoice, Payment, Scholarship, StudentScholarship,
  BookCategory, LibraryBook, BookLoan,
  Hostel, Room, Accommodation, HostelComplaint,
  JobPosition, Recruitment, LeaveRequest, StaffAttendance, Payroll,
  Laboratory, Equipment, EquipmentLoan,
  Notification, Announcement, Message,
  Internship, ResearchProject, ThesisSubmission, GraduationRecord, Alumni, QualityEvaluation,
};

module.exports = models;

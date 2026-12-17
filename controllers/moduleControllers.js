// Consolidated CRUD controllers for institutional modules using the generic factory.
const {
  Faculty, Department, Program, Course, AcademicYear, Semester, ClassGroup, Classroom,
  CourseAssignment, Student, Applicant, Staff, Timetable, Attendance, Assignment,
  AssignmentSubmission, Material, Examination, ExamResult, Result,
  FeeStructure, Invoice, Payment, Scholarship,
  BookCategory, LibraryBook, BookLoan,
  Hostel, Room, Accommodation, HostelComplaint,
  JobPosition, Recruitment, LeaveRequest, StaffAttendance, Payroll,
  Laboratory, Equipment, EquipmentLoan,
  Announcement, Message, Notification,
  Internship, ResearchProject, ThesisSubmission, GraduationRecord, Alumni,
  QualityEvaluation, User, Role, Permission,
} = require('../models');
const { moduleCrud } = require('./crudController');
const { hashPassword, generateStudentNumber, generateStaffNumber, generateApplicationNumber, generateInvoiceNumber, toInt } = require('../utils/helpers');
const { Op } = require('sequelize');

const opts = (fields, title, viewPath, extra = {}) => ({ fields, title, viewPath, ...extra });

// ---------- Academic structure ----------

const faculties = moduleCrud(Faculty, opts(
  ['name', 'code', 'description', 'headId'], 'Faculties', 'academics/faculties',
  { searchFields: ['name', 'code'] }
));

const departments = moduleCrud(Department, opts(
  ['name', 'code', 'facultyId', 'description', 'headId'], 'Departments', 'academics/departments',
  {
    searchFields: ['name', 'code'],
    includes: [{ model: Faculty, attributes: ['name'] }],
    extraFormData: async () => ({ faculties: await Faculty.findAll({ order: [['name', 'ASC']] }) }),
  }
));

const programs = moduleCrud(Program, opts(
  ['name', 'code', 'degreeLevel', 'durationYears', 'departmentId', 'description'], 'Programs', 'academics/programs',
  {
    searchFields: ['name', 'code'],
    includes: [{ model: Department, include: [{ model: Faculty, attributes: ['name'] }] }],
    extraFormData: async () => ({ departments: await Department.findAll({ include: [{ model: Faculty, attributes: ['name'] }], order: [['name', 'ASC']] }) }),
  }
));

const courses = moduleCrud(Course, opts(
  ['code', 'title', 'description', 'creditUnits', 'semester', 'departmentId', 'programId', 'enrollmentLimit', 'isActive'],
  'Courses', 'academics/courses',
  {
    searchFields: ['code', 'title'],
    includes: [{ model: Department, attributes: ['name', 'code'] }, { model: Program, attributes: ['name', 'code'] }],
    extraFormData: async () => ({
      departments: await Department.findAll({ order: [['name', 'ASC']] }),
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
    }),
  }
));

const academicYears = moduleCrud(AcademicYear, opts(
  ['name', 'startDate', 'endDate', 'isCurrent'], 'Academic Years', 'academics/years',
  { searchFields: ['name'] }
));

const semesters = moduleCrud(Semester, opts(
  ['name', 'academicYearId', 'sequence', 'startDate', 'endDate', 'isCurrent'], 'Semesters', 'academics/semesters',
  {
    searchFields: ['name'],
    includes: [{ model: AcademicYear, attributes: ['name'] }],
    extraFormData: async () => ({ academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }) }),
  }
));

const classGroups = moduleCrud(ClassGroup, opts(
  ['name', 'programId', 'academicYearId', 'semesterId'], 'Class Groups', 'academics/groups',
  {
    searchFields: ['name'],
    extraFormData: async () => ({
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
    }),
  }
));

const classrooms = moduleCrud(Classroom, opts(
  ['name', 'building', 'capacity', 'type'], 'Classrooms', 'academics/classrooms',
  { searchFields: ['name', 'building'] }
));

const courseAssignments = moduleCrud(CourseAssignment, opts(
  ['courseId', 'staffId', 'academicYearId', 'semesterId', 'classGroupId'], 'Course Assignments', 'academics/course-assignments',
  {
    includes: [{ model: Course, attributes: ['code', 'title'] }, { model: Staff, attributes: ['firstName', 'lastName', 'staffNumber'] }],
    extraFormData: async () => ({
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
      staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
      classGroups: await ClassGroup.findAll({ order: [['name', 'ASC']] }),
    }),
  }
));

// ---------- Students & staff ----------

const students = moduleCrud(Student, opts(
  ['studentNumber', 'firstName', 'lastName', 'gender', 'dateOfBirth', 'email', 'phone', 'address',
   'programId', 'departmentId', 'currentYear', 'currentSemester', 'status', 'admissionDate', 'guardianName', 'guardianPhone'],
  'Students', 'students',
  {
    searchFields: ['studentNumber', 'firstName', 'lastName', 'email'],
    includes: [{ model: Program, attributes: ['name', 'code'] }, { model: Department, attributes: ['name'] }],
    extraFormData: async () => ({
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
      departments: await Department.findAll({ order: [['name', 'ASC']] }),
    }),
    beforeCreate: async (data) => { if (!data.studentNumber) data.studentNumber = generateStudentNumber(Date.now()); },
  }
));

const applicants = moduleCrud(Applicant, opts(
  ['applicationNumber', 'firstName', 'lastName', 'email', 'phone', 'gender', 'dateOfBirth',
   'programId', 'academicYearId', 'previousSchool', 'status', 'reviewNotes'],
  'Applicants', 'students/applicants',
  {
    searchFields: ['applicationNumber', 'firstName', 'lastName', 'email'],
    includes: [{ model: Program, attributes: ['name', 'code'] }],
    extraFormData: async () => ({
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
    }),
    beforeCreate: async (data) => { if (!data.applicationNumber) data.applicationNumber = generateApplicationNumber(Date.now()); },
  }
));

const staff = moduleCrud(Staff, opts(
  ['staffNumber', 'firstName', 'lastName', 'email', 'phone', 'gender', 'departmentId', 'facultyId',
   'position', 'employmentType', 'hireDate', 'status', 'qualifications'],
  'Staff', 'staff',
  {
    searchFields: ['staffNumber', 'firstName', 'lastName', 'email', 'position'],
    includes: [{ model: Department, attributes: ['name'] }],
    extraFormData: async () => ({
      departments: await Department.findAll({ order: [['name', 'ASC']] }),
      faculties: await Faculty.findAll({ order: [['name', 'ASC']] }),
    }),
    beforeCreate: async (data) => { if (!data.staffNumber) data.staffNumber = generateStaffNumber(Date.now()); },
  }
));

// ---------- Finance ----------

const feeStructures = moduleCrud(FeeStructure, opts(
  ['name', 'programId', 'academicYearId', 'semesterId', 'amount', 'feeType', 'isActive'],
  'Fee Structures', 'finance/fees',
  {
    includes: [{ model: require('../models').Program, attributes: ['name'] }],
    extraFormData: async () => ({
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
    }),
  }
));

const invoices = moduleCrud(Invoice, opts(
  ['invoiceNumber', 'studentId', 'feeStructureId', 'academicYearId', 'semesterId', 'amount', 'discount', 'status', 'dueDate'],
  'Invoices', 'finance/invoices',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
    searchFields: ['invoiceNumber'],
    extraFormData: async () => ({
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
      feeStructures: await FeeStructure.findAll({ where: { isActive: true } }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
    }),
    beforeCreate: async (data) => { if (!data.invoiceNumber) data.invoiceNumber = generateInvoiceNumber(Date.now()); },
  }
));

const payments = moduleCrud(Payment, opts(
  ['invoiceId', 'studentId', 'amount', 'method', 'reference', 'paidAt', 'status'],
  'Payments', 'finance/payments',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }, { model: Invoice, attributes: ['invoiceNumber'] }],
    searchFields: ['reference'],
    extraFormData: async () => ({
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
      invoices: await Invoice.findAll({ where: { status: { [Op.ne]: 'Paid' } } }),
    }),
    afterCreate: async (payment) => {
      if (!payment.invoiceId) return;
      const invoice = await Invoice.findByPk(payment.invoiceId);
      if (!invoice) return;
      const paid = await Payment.sum('amount', { where: { invoiceId: invoice.id, status: 'Completed' } });
      const total = parseFloat(invoice.amount) - parseFloat(invoice.discount || 0);
      await invoice.update({ status: paid >= total ? 'Paid' : 'Partially Paid' });
    },
  }
));

const scholarships = moduleCrud(Scholarship, opts(
  ['name', 'description', 'amount', 'coverage', 'academicYearId'],
  'Scholarships', 'finance/scholarships',
  { extraFormData: async () => ({ academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }) }) }
));

// ---------- Library ----------

const bookCategories = moduleCrud(BookCategory, opts(
  ['name', 'description'], 'Book Categories', 'library/categories', { searchFields: ['name'] }
));

const libraryBooks = moduleCrud(LibraryBook, opts(
  ['title', 'author', 'publisher', 'isbn', 'categoryId', 'copiesTotal', 'copiesAvailable', 'shelfLocation'],
  'Library Books', 'library/books',
  {
    searchFields: ['title', 'author', 'isbn'],
    includes: [{ model: BookCategory, attributes: ['name'] }],
    extraFormData: async () => ({ categories: await BookCategory.findAll({ order: [['name', 'ASC']] }) }),
  }
));

const bookLoans = moduleCrud(BookLoan, opts(
  ['bookId', 'studentId', 'staffId', 'dueDate', 'status', 'fine'],
  'Book Loans', 'library/loans',
  {
    includes: [{ model: LibraryBook, attributes: ['title'] }, { model: Student, attributes: ['firstName', 'lastName'] }],
    extraFormData: async () => ({
      books: await LibraryBook.findAll({ where: { copiesAvailable: { [Op.gt]: 0 } }, order: [['title', 'ASC']] }),
      students: await Student.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
    }),
    beforeCreate: async (data, req, Model) => {
      data.borrowedAt = new Date();
      const book = await LibraryBook.findByPk(data.bookId);
      if (book && book.copiesAvailable > 0) {
        await book.update({ copiesAvailable: book.copiesAvailable - 1 });
      }
    },
    beforeUpdate: async (record, data) => {
      if (data.status === 'Returned' && record.status !== 'Returned') {
        const book = await LibraryBook.findByPk(record.bookId);
        if (book) await book.update({ copiesAvailable: book.copiesAvailable + 1 });
        data.returnedAt = new Date();
      }
    },
  }
));

// ---------- Hostel ----------

const hostels = moduleCrud(Hostel, opts(
  ['name', 'type', 'address'], 'Hostels', 'hostel/hostels', { searchFields: ['name'] }
));

const rooms = moduleCrud(Room, opts(
  ['hostelId', 'roomNumber', 'capacity', 'occupied'], 'Rooms', 'hostel/rooms',
  {
    includes: [{ model: Hostel, attributes: ['name'] }],
    searchFields: ['roomNumber'],
    extraFormData: async () => ({ hostels: await Hostel.findAll({ order: [['name', 'ASC']] }) }),
  }
));

const accommodations = moduleCrud(Accommodation, opts(
  ['studentId', 'roomId', 'status', 'monthlyFee'],
  'Accommodation Allocations', 'hostel/accommodations',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }, { model: Room, include: [{ model: Hostel, attributes: ['name'] }] }],
    extraFormData: async () => ({
      students: await Student.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
      rooms: await Room.findAll({ include: [{ model: Hostel, attributes: ['name'] }] }),
    }),
  }
));

const hostelComplaints = moduleCrud(HostelComplaint, opts(
  ['studentId', 'accommodationId', 'type', 'description', 'status'],
  'Hostel Complaints', 'hostel/complaints',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
    extraFormData: async () => ({ students: await Student.findAll({ order: [['lastName', 'ASC']] }) }),
  }
));

// ---------- HR ----------

const jobPositions = moduleCrud(JobPosition, opts(
  ['title', 'departmentId', 'description'], 'Job Positions', 'hr/positions',
  { extraFormData: async () => ({ departments: await Department.findAll({ order: [['name', 'ASC']] }) }) }
));

const recruitments = moduleCrud(Recruitment, opts(
  ['positionId', 'title', 'description', 'status', 'closingDate'], 'Recruitments', 'hr/recruitment',
  {
    includes: [{ model: JobPosition, attributes: ['title'] }],
    extraFormData: async () => ({ positions: await JobPosition.findAll({ order: [['title', 'ASC']] }) }),
  }
));

const leaveRequests = moduleCrud(LeaveRequest, opts(
  ['staffId', 'type', 'startDate', 'endDate', 'reason', 'status', 'approvedBy'],
  'Leave Requests', 'hr/leave',
  {
    includes: [{ model: Staff, attributes: ['firstName', 'lastName', 'staffNumber'] }],
    extraFormData: async () => ({ staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }) }),
  }
));

const staffAttendance = moduleCrud(StaffAttendance, opts(
  ['staffId', 'date', 'checkIn', 'checkOut', 'status'], 'Staff Attendance', 'hr/attendance',
  {
    includes: [{ model: Staff, attributes: ['firstName', 'lastName', 'staffNumber'] }],
    extraFormData: async () => ({ staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }) }),
  }
));

const payrolls = moduleCrud(Payroll, opts(
  ['staffId', 'month', 'year', 'basicSalary', 'allowances', 'deductions', 'netSalary', 'status'],
  'Payroll', 'hr/payroll',
  {
    includes: [{ model: Staff, attributes: ['firstName', 'lastName', 'staffNumber'] }],
    extraFormData: async () => ({ staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }) }),
    beforeCreate: async (data) => {
      data.netSalary = (parseFloat(data.basicSalary || 0) + parseFloat(data.allowances || 0) - parseFloat(data.deductions || 0)).toFixed(2);
    },
    beforeUpdate: async (record, data) => {
      const b = parseFloat(data.basicSalary ?? record.basicSalary) || 0;
      const a = parseFloat(data.allowances ?? record.allowances) || 0;
      const d = parseFloat(data.deductions ?? record.deductions) || 0;
      data.netSalary = (b + a - d).toFixed(2);
    },
  }
));

// ---------- Labs ----------

const laboratories = moduleCrud(Laboratory, opts(
  ['name', 'code', 'departmentId', 'capacity', 'location'], 'Laboratories', 'labs/laboratories',
  { extraFormData: async () => ({ departments: await Department.findAll({ order: [['name', 'ASC']] }) }) }
));

const equipment = moduleCrud(Equipment, opts(
  ['name', 'code', 'category', 'laboratoryId', 'purchaseDate', 'status'], 'Equipment', 'labs/equipment',
  {
    includes: [{ model: Laboratory, attributes: ['name'] }],
    extraFormData: async () => ({ laboratories: await Laboratory.findAll({ order: [['name', 'ASC']] }) }),
  }
));

const equipmentLoans = moduleCrud(EquipmentLoan, opts(
  ['equipmentId', 'borrowedBy', 'borrowerType', 'dueDate', 'status'], 'Equipment Loans', 'labs/loans',
  {
    includes: [{ model: Equipment, attributes: ['name', 'code'] }],
    extraFormData: async () => ({
      equipment: await Equipment.findAll({ where: { status: { [Op.in]: ['Available', 'In Use'] } }, order: [['name', 'ASC']] }),
      staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
    }),
  }
));

// ---------- Communication ----------

const announcements = moduleCrud(Announcement, {
  fields: ['title', 'body', 'scope', 'scopeId', 'priority', 'expiresAt'],
  title: 'Announcements', viewPath: 'communication/announcements', basePath: '/announcements/manage',
  searchFields: ['title'],
});

const messages = moduleCrud(Message, {
  fields: ['senderId', 'receiverId', 'subject', 'body', 'isRead'],
  title: 'Messages', viewPath: 'communication/messages', basePath: '/messages-admin',
  includes: [
    { model: User, as: 'sender', attributes: ['firstName', 'lastName'] },
    { model: User, as: 'receiver', attributes: ['firstName', 'lastName'] },
  ],
  extraFormData: async (req) => ({ users: await User.findAll({ where: { isActive: true }, order: [['firstName', 'ASC']] }) }),
});

// ---------- Advanced ----------

const internships = moduleCrud(Internship, opts(
  ['studentId', 'organization', 'position', 'supervisor', 'startDate', 'endDate', 'status', 'evaluation', 'grade'],
  'Internships', 'advanced/internships',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
    extraFormData: async () => ({ students: await Student.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }) }),
  }
));

const researchProjects = moduleCrud(ResearchProject, opts(
  ['title', 'description', 'studentId', 'staffId', 'departmentId', 'status', 'startDate', 'endDate'],
  'Research Projects', 'advanced/research',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName'] }],
    extraFormData: async () => ({
      students: await Student.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
      staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
      departments: await Department.findAll({ order: [['name', 'ASC']] }),
    }),
  }
));

const thesisSubmissions = moduleCrud(ThesisSubmission, opts(
  ['researchProjectId', 'studentId', 'submissionType', 'filePath', 'feedback', 'status'],
  'Thesis Submissions', 'advanced/thesis',
  {
    includes: [{ model: ResearchProject, attributes: ['title'] }, { model: Student, attributes: ['firstName', 'lastName'] }],
    extraFormData: async () => ({
      projects: await ResearchProject.findAll({ order: [['title', 'ASC']] }),
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
    }),
  }
));

const graduationRecords = moduleCrud(GraduationRecord, opts(
  ['studentId', 'programId', 'academicYearId', 'graduationDate', 'degreeClassification', 'status',
   'clearanceAcademic', 'clearanceFinancial', 'clearanceLibrary'],
  'Graduation Records', 'advanced/graduation',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
    extraFormData: async () => ({
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
    }),
  }
));

const alumni = moduleCrud(Alumni, opts(
  ['studentId', 'firstName', 'lastName', 'email', 'phone', 'programId', 'graduationYear', 'currentEmployer', 'currentPosition'],
  'Alumni', 'advanced/alumni',
  {
    includes: [{ model: Student, attributes: ['firstName', 'lastName'] }],
    extraFormData: async () => ({
      students: await Student.findAll({ where: { status: 'Graduated' }, order: [['lastName', 'ASC']] }),
      programs: await Program.findAll({ order: [['name', 'ASC']] }),
    }),
  }
));

const qualityEvaluations = moduleCrud(QualityEvaluation, opts(
  ['targetType', 'targetId', 'studentId', 'rating', 'comments', 'academicYearId', 'semesterId'],
  'Quality Evaluations', 'advanced/qa',
  {
    extraFormData: async () => ({
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
    }),
  }
));

module.exports = {
  faculties, departments, programs, courses, academicYears, semesters, classGroups, classrooms, courseAssignments,
  students, applicants, staff,
  feeStructures, invoices, payments, scholarships,
  bookCategories, libraryBooks, bookLoans,
  hostels, rooms, accommodations, hostelComplaints,
  jobPositions, recruitments, leaveRequests, staffAttendance, payrolls,
  laboratories, equipment, equipmentLoans,
  announcements, messages,
  internships, researchProjects, thesisSubmissions, graduationRecords, alumni, qualityEvaluations,
};

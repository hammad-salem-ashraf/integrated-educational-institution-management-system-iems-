// Application constants: roles, statuses, grading scale
const ROLES = [
  { name: 'Super Administrator', slug: 'super-admin', description: 'Full system access' },
  { name: 'Institution Administrator', slug: 'institution-admin', description: 'Institution-wide administration' },
  { name: 'Registrar', slug: 'registrar', description: 'Admissions, enrollment and academic records' },
  { name: 'Dean / Head of Faculty', slug: 'dean', description: 'Faculty oversight' },
  { name: 'Head of Department', slug: 'hod', description: 'Department management' },
  { name: 'Lecturer', slug: 'lecturer', description: 'Teaching staff' },
  { name: 'Student', slug: 'student', description: 'Enrolled student' },
  { name: 'Finance Officer', slug: 'finance', description: 'Fees, invoices and payments' },
  { name: 'Librarian', slug: 'librarian', description: 'Library management' },
  { name: 'HR Officer', slug: 'hr-officer', description: 'Human resources' },
  { name: 'Examination Officer', slug: 'exam-officer', description: 'Examinations and results' },
  { name: 'Hostel Manager', slug: 'hostel-manager', description: 'Accommodation management' },
  { name: 'Lab Technician', slug: 'lab-technician', description: 'Laboratories and equipment' },
  { name: 'Storekeeper', slug: 'storekeeper', description: 'Stores and inventory' },
  { name: 'Transport Officer', slug: 'transport-officer', description: 'Transport services' },
  { name: 'Receptionist', slug: 'receptionist', description: 'Front desk services' },
  { name: 'Career Guidance Officer', slug: 'career-officer', description: 'Careers and internships' },
  { name: 'Quality Assurance Officer', slug: 'qa-officer', description: 'Quality assurance' },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// 4.0 grading scale: minScore -> {grade, point}
const GRADING_SCALE = [
  { min: 80, grade: 'A', point: 4.0 },
  { min: 75, grade: 'A-', point: 3.7 },
  { min: 70, grade: 'B+', point: 3.3 },
  { min: 65, grade: 'B', point: 3.0 },
  { min: 60, grade: 'B-', point: 2.7 },
  { min: 55, grade: 'C+', point: 2.3 },
  { min: 50, grade: 'C', point: 2.0 },
  { min: 45, grade: 'C-', point: 1.7 },
  { min: 40, grade: 'D', point: 1.3 },
  { min: 0, grade: 'F', point: 0.0 },
];

function gradeFor(score) {
  const s = parseFloat(score);
  const row = GRADING_SCALE.find(r => s >= r.min);
  return row || GRADING_SCALE[GRADING_SCALE.length - 1];
}

module.exports = { ROLES, DAYS, GRADING_SCALE, gradeFor };

const express = require('express');
const router = express.Router();
const mc = require('../controllers/moduleControllers');
const { isAuthenticated } = require('../middleware/roleMiddleware');
const { permission, anyPermission } = require('../middleware/permissionMiddleware');

router.use(isAuthenticated);

// Helper to register standard CRUD routes
function crud(path, controller, perm) {
  router.get(`/${path}`, permission(perm, 'read'), controller.index);
  router.get(`/${path}/create`, permission(perm, 'create'), controller.showCreate);
  router.post(`/${path}`, permission(perm, 'create'), controller.create);
  router.get(`/${path}/:id/edit`, permission(perm, 'update'), controller.showEdit);
  router.post(`/${path}/:id`, permission(perm, 'update'), controller.update);
  router.post(`/${path}/:id/delete`, permission(perm, 'delete'), controller.remove);
}

// Academic structure
crud('faculties', mc.faculties, 'academics');
crud('departments', mc.departments, 'academics');
crud('programs', mc.programs, 'academics');
crud('courses', mc.courses, 'academics');
crud('academic-years', mc.academicYears, 'academics');
crud('semesters', mc.semesters, 'academics');
crud('class-groups', mc.classGroups, 'academics');
crud('classrooms', mc.classrooms, 'academics');
crud('course-assignments', mc.courseAssignments, 'academics');

// Students & staff
crud('students', mc.students, 'students');
crud('applicants', mc.applicants, 'admissions');
crud('staff', mc.staff, 'staff');

// Finance
crud('fee-structures', mc.feeStructures, 'finance');
crud('invoices', mc.invoices, 'finance');
crud('payments', mc.payments, 'finance');
crud('scholarships', mc.scholarships, 'finance');

// Library
crud('book-categories', mc.bookCategories, 'library');
crud('books', mc.libraryBooks, 'library');
crud('book-loans', mc.bookLoans, 'library');

// Hostel
crud('hostels', mc.hostels, 'hostel');
crud('rooms', mc.rooms, 'hostel');
crud('accommodations', mc.accommodations, 'hostel');
crud('hostel-complaints', mc.hostelComplaints, 'hostel');

// HR
crud('job-positions', mc.jobPositions, 'hr');
crud('recruitments', mc.recruitments, 'hr');
crud('leave-requests', mc.leaveRequests, 'hr');
crud('staff-attendance', mc.staffAttendance, 'hr');
crud('payroll', mc.payrolls, 'hr');

// Labs
crud('laboratories', mc.laboratories, 'labs');
crud('equipment', mc.equipment, 'labs');
crud('equipment-loans', mc.equipmentLoans, 'labs');

// Communication
crud('announcements/manage', mc.announcements, 'communication');
crud('messages-admin', mc.messages, 'communication');

// Advanced
crud('internships', mc.internships, 'internships');
crud('research-projects', mc.researchProjects, 'research');
crud('thesis-submissions', mc.thesisSubmissions, 'research');
crud('graduation-records', mc.graduationRecords, 'graduation');
crud('alumni', mc.alumni, 'alumni');
crud('quality-evaluations', mc.qualityEvaluations, 'qa');

module.exports = router;

const express = require('express');
const router = express.Router();
const { isAuthenticated, hasRole } = require('../middleware/roleMiddleware');
const { permission, anyPermission } = require('../middleware/permissionMiddleware');
const studentOps = require('../controllers/studentOpsController');
const timetable = require('../controllers/timetableController');
const attendance = require('../controllers/attendanceController');
const lms = require('../controllers/lmsController');
const exams = require('../controllers/examController');

router.use(isAuthenticated);

// Student ops (enrollment, registration, results)
router.post('/students/:id/enroll', permission('students', 'update'), studentOps.enroll);
router.get('/students/:id/enrollments', permission('students', 'read'), studentOps.studentEnrollments);
router.get('/students/:id/register', anyPermission([['students', 'update'], ['registrations', 'update']]), studentOps.showRegistration);
router.post('/students/:id/register', anyPermission([['students', 'update'], ['registrations', 'update']]), studentOps.registerCourse);
router.post('/registrations/:regId/drop', studentOps.dropCourse);
router.get('/my/registration', studentOps.myRegistration);
router.post('/my/register-course', async (req, res, next) => {
  try {
    const { Student } = require('../models');
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile.'); return res.redirect('/dashboard'); }
    req.body.studentId = student.id;
    return studentOps.registerCourse(req, res, next);
  } catch (e) { next(e); }
});
router.get('/my/results', studentOps.myResults);
router.get('/my-results', (req, res) => res.redirect('/my/results'));

// Timetable
router.get('/timetable', permission('academics', 'read'), timetable.index);
router.post('/timetable', permission('academics', 'create'), timetable.create);
router.post('/timetable/:id', permission('academics', 'update'), timetable.update);
router.post('/timetable/:id/delete', permission('academics', 'delete'), timetable.remove);
router.get('/my/timetable', timetable.myTimetable);

// Attendance
router.get('/attendance', permission('attendance', 'read'), attendance.index);
router.get('/attendance/mark', permission('attendance', 'update'), attendance.markForm);
router.post('/attendance/mark', permission('attendance', 'update'), attendance.markSubmit);
router.get('/attendance/my', attendance.myAttendance);
router.get('/attendance/report/:courseId', permission('attendance', 'read'), attendance.courseReport);

// LMS
router.get('/lms/materials', permission('lms', 'read'), lms.materialsIndex);
router.post('/lms/materials', permission('lms', 'create'), lms.uploadMaterial);
router.post('/lms/materials/:id/delete', permission('lms', 'delete'), lms.deleteMaterial);
router.get('/lms/assignments', permission('lms', 'read'), lms.assignmentsIndex);
router.post('/lms/assignments', permission('lms', 'create'), lms.createAssignment);
router.post('/lms/assignments/:id', permission('lms', 'update'), lms.editAssignment);
router.post('/lms/assignments/:id/delete', permission('lms', 'delete'), lms.deleteAssignment);
router.get('/lms/assignments/:id/submissions', permission('lms', 'read'), lms.submissions);
router.post('/lms/assignments/:id/submit', lms.submitAssignment);
router.post('/lms/submissions/:subId/grade', permission('lms', 'update'), lms.gradeSubmission);
router.get('/lms/my-assignments', lms.myAssignments);

// Examinations & results
router.get('/examinations', permission('examinations', 'read'), exams.examsIndex);
router.post('/examinations', permission('examinations', 'create'), exams.createExam);
router.post('/examinations/:id/delete', permission('examinations', 'delete'), exams.deleteExam);
router.get('/examinations/:id/marks', permission('examinations', 'update'), exams.marksForm);
router.post('/examinations/:id/marks', permission('examinations', 'update'), exams.marksSubmit);
router.get('/examinations/:id/results', permission('examinations', 'read'), exams.examResults);
router.post('/examinations/:id/verify', permission('examinations', 'approve'), exams.verifyResults);
router.post('/examinations/:id/publish', permission('examinations', 'approve'), exams.publishResults);
router.get('/results', permission('results', 'read'), exams.resultsIndex);

module.exports = router;

const {
  Student, Staff, Faculty, Department, Program, Course, Enrollment, CourseRegistration,
  Invoice, Payment, LibraryBook, BookLoan, Room, Hostel, Accommodation, Attendance,
  Assignment, AssignmentSubmission, Examination, Result, Timetable, Announcement,
  Notification, User, AuditLog, ResearchProject, Internship, GraduationRecord,
  CourseAssignment,
} = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { gradeFor } = require('../utils/constants');

async function countsSafe(promises) {
  const results = await Promise.allSettled(promises);
  return results.map(r => (r.status === 'fulfilled' ? r.value : 0));
}

// Resolve the Student/Staff profile linked to the logged-in user
async function getProfile(req) {
  const roles = req.userRoleSlugs || [];
  let student = null, staff = null;
  if (roles.includes('student')) student = await Student.findOne({ where: { userId: req.user.id }, include: [{ model: Program }] });
  else if (['lecturer', 'dean', 'hod', 'hr-officer', 'finance', 'librarian', 'exam-officer', 'hostel-manager', 'lab-technician', 'qa-officer', 'career-officer', 'registrar', 'institution-admin'].includes(roles[0]) || roles.length) {
    staff = await Staff.findOne({ where: { userId: req.user.id } });
  }
  return { student, staff };
}

async function dashboard(req, res, next) {
  try {
    const roles = req.userRoleSlugs || [];
    const { student, staff } = await getProfile(req);
    let data = { title: 'Dashboard', roles };

    if (roles.includes('super-admin')) {
      const [users, students, employees, faculties, departments, programs, activeCourses, auditCount, pendingApplicants] = await countsSafe([
        User.count(), Student.count(), Staff.count(), Faculty.count(), Department.count(),
        Program.count({ where: { isActive: { [Op.ne]: false } } }), Course.count(),
        AuditLog.count(),
        require('../models').Applicant.count({ where: { status: 'Submitted' } }),
      ]);
      const recentLogs = await AuditLog.findAll({ order: [['id', 'DESC']], limit: 10 });
      data = { ...data, users, students, employees, faculties, departments, programs, activeCourses, auditCount, pendingApplicants, recentLogs };
      return res.render('dashboards/super-admin', data);
    }

    if (roles.includes('institution-admin') || roles.includes('registrar')) {
      const [students, staff, faculties, departments, programs, courses, enrollments, pendingApplicants] = await countsSafe([
        Student.count(), Staff.count(), Faculty.count(), Department.count(), Program.count(),
        Course.count(), Enrollment.count(),
        require('../models').Applicant.count({ where: { status: 'Submitted' } }),
      ]);
      const recentAnnouncements = await Announcement.findAll({ order: [['id', 'DESC']], limit: 5 });
      data = { ...data, students, staff, faculties, departments, programs, courses, enrollments, pendingApplicants, recentAnnouncements };
      return res.render('dashboards/institution-admin', data);
    }

    if (roles.includes('student') && student) {
      const sid = student.id;
      const [regs, attendance, assignments, upcomingExams, results, invoices, notifCount] = await countsSafe([
        CourseRegistration.count({ where: { studentId: sid, status: 'Registered' } }),
        Attendance.count({ where: { studentId: sid } }),
        AssignmentSubmission.count({ where: { studentId: sid } }),
        Examination.count({ where: { examDate: { [Op.gte]: new Date() } } }),
        Result.count({ where: { studentId: sid, status: 'Published' } }),
        Invoice.count({ where: { studentId: sid, status: { [Op.ne]: 'Paid' } } }),
        Notification.count({ where: { userId: req.user.id, isRead: false } }),
      ]);
      const courses = await CourseRegistration.findAll({
        where: { studentId: sid, status: 'Registered' },
        include: [{ model: Course }],
        limit: 10,
      });
      const notifications = await Notification.findAll({ where: { userId: req.user.id }, order: [['id', 'DESC']], limit: 8 });
      data = { ...data, student, regs, attendance, assignments, upcomingExams, results, invoices, notifCount, courses, notifications };
      return res.render('dashboards/student', data);
    }

    if (roles.includes('lecturer') || roles.includes('dean') || roles.includes('hod')) {
      const staffId = staff ? staff.id : null;
      const myCourses = staffId ? await CourseAssignment.findAll({
        where: { staffId }, include: [{ model: Course }, { model: require('../models').Semester }],
      }) : [];
      const courseIds = myCourses.map(c => c.courseId);
      const [students, pendingSubs, upcomingExams] = await countsSafe([
        CourseRegistration.count({ where: { courseId: { [Op.in]: courseIds.length ? courseIds : [0] }, status: 'Registered' } }),
        AssignmentSubmission.count({ where: { status: 'Submitted', Assignment: { courseId: { [Op.in]: courseIds.length ? courseIds : [0] } } }, include: [{ model: Assignment }] }).catch(() => 0),
        Examination.count({ where: { courseId: { [Op.in]: courseIds.length ? courseIds : [0] }, examDate: { [Op.gte]: new Date() } } }),
      ]);
      const today = new Date().toISOString().slice(0, 10);
      const todayClasses = staffId ? await Timetable.count({ where: { staffId } }).catch(() => 0) : 0;
      const notifications = await Notification.findAll({ where: { userId: req.user.id }, order: [['id', 'DESC']], limit: 8 });
      data = { ...data, staff, myCourses, students, pendingSubs, upcomingExams, todayClasses, notifications };
      return res.render('dashboards/lecturer', data);
    }

    if (roles.includes('finance')) {
      const [collected, outstanding, recentPayments, unpaidInvoices] = await countsSafe([
        Payment.sum('amount', { where: { status: 'Completed' } }),
        Invoice.sum('amount', { where: { status: { [Op.ne]: 'Paid' } } }),
        Payment.count(),
        Invoice.count({ where: { status: { [Op.ne]: 'Paid' } } }),
      ]);
      const recent = await Payment.findAll({ order: [['id', 'DESC']], limit: 10, include: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }] });
      data = { ...data, collected: collected || 0, outstanding: outstanding || 0, recentPayments, unpaidInvoices, recent };
      return res.render('dashboards/finance', data);
    }

    // Generic dashboard for all other roles
    const notifications = await Notification.findAll({ where: { userId: req.user.id }, order: [['id', 'DESC']], limit: 10 });
    const announcements = await Announcement.findAll({ order: [['id', 'DESC']], limit: 10 });
    data = { ...data, student, staff, notifications, announcements, stats: {} };
    res.render('dashboards/generic', data);
  } catch (e) { next(e); }
}

module.exports = { dashboard, getProfile };

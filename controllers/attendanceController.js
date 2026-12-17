const { Attendance, Student, Course, CourseRegistration, CourseAssignment, Staff, sequelize, Op } = require('../models');
const { literal } = require('sequelize');

// Lecturer marks attendance for a course session
async function markForm(req, res, next) {
  try {
    const { courseId, date } = req.query;
    const courses = await Course.findAll({ order: [['code', 'ASC']] });
    if (!courseId) {
      return res.render('attendance/mark', {
        title: 'Mark Attendance', courseId: null, date: new Date().toISOString().slice(0, 10),
        students: [], courses, pickCourse: true,
      });
    }
    const day = date || new Date().toISOString().slice(0, 10);
    const students = await CourseRegistration.findAll({
      where: { courseId: parseInt(courseId), status: 'Registered' },
      include: [{ model: Student, attributes: ['id', 'firstName', 'lastName', 'studentNumber'] }],
    });
    const existing = await Attendance.findAll({ where: { courseId: parseInt(courseId), date: day } });
    const map = {};
    existing.forEach(a => { map[a.studentId] = a.status; });
    res.render('attendance/mark', {
      title: 'Mark Attendance', courseId: parseInt(courseId), date: day,
      students: students.map(r => ({ ...r.Student.toJSON(), status: map[r.studentId] || 'Present' })),
      courses,
    });
  } catch (e) { next(e); }
}

async function markSubmit(req, res, next) {
  try {
    const { courseId, date } = req.body;
    const records = {};
    for (const [k, v] of Object.entries(req.body)) {
      const sid = k.replace(/^rec_/, '');
      if (k.startsWith('rec_') && /^\d+$/.test(sid)) records[sid] = v;
    }
    const courseAssignment = await CourseAssignment.findOne({ where: { courseId } });
    const t = await sequelize.transaction();
    try {
      for (const [studentId, status] of Object.entries(records)) {
        await Attendance.upsert({
          studentId: parseInt(studentId), courseId: parseInt(courseId), date,
          status, markedBy: req.user.id, courseAssignmentId: courseAssignment?.id || null,
        }, { transaction: t });
      }
      await t.commit();
    } catch (e) { await t.rollback(); throw e; }
    req.flash('success', 'Attendance saved.');
    res.redirect('/attendance');
  } catch (e) { next(e); }
}

// Attendance overview page
async function index(req, res, next) {
  try {
    const { page = 1 } = req.query;
    const limit = 20, offset = (page - 1) * limit;
    const where = {};
    if (req.query.courseId) where.courseId = req.query.courseId;
    if (req.query.studentId) where.studentId = req.query.studentId;
    if (req.query.date) where.date = req.query.date;
    const { rows, count } = await Attendance.findAndCountAll({
      where, include: [
        { model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] },
        { model: Course, attributes: ['code', 'title'] },
      ],
      limit, offset, order: [['date', 'DESC'], ['id', 'DESC']],
    });
    res.render('attendance/index', {
      title: 'Attendance', records: rows, count, page,
      totalPages: Math.ceil(count / limit),
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
      students: await Student.findAll({ order: [['lastName', 'ASC']] }),
      filters: req.query,
    });
  } catch (e) { next(e); }
}

// Student's own attendance
async function myAttendance(req, res, next) {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile.'); return res.redirect('/dashboard'); }
    const records = await Attendance.findAll({
      where: { studentId: student.id },
      include: [{ model: Course, attributes: ['code', 'title'] }],
      order: [['date', 'DESC']], limit: 200,
    });
    const total = records.length;
    const present = records.filter(r => r.status === 'Present' || r.status === 'Late').length;
    const pct = total ? ((present / total) * 100).toFixed(1) : 0;
    res.render('attendance/my', { title: 'My Attendance', records, student, total, present, pct });
  } catch (e) { next(e); }
}

// Per-course attendance report
async function courseReport(req, res, next) {
  try {
    const courseId = parseInt(req.params.courseId);
    const rows = await Attendance.findAll({
      where: { courseId },
      include: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
      order: [['studentId', 'ASC'], ['date', 'ASC']],
    });
    const byStudent = {};
    rows.forEach(r => {
      const sid = r.studentId;
      if (!byStudent[sid]) byStudent[sid] = { student: r.Student, total: 0, present: 0 };
      byStudent[sid].total++;
      if (r.status === 'Present' || r.status === 'Late') byStudent[sid].present++;
    });
    const report = Object.values(byStudent).map(s => ({
      ...s, pct: s.total ? ((s.present / s.total) * 100).toFixed(1) : 0,
    }));
    const course = await Course.findByPk(courseId);
    res.render('attendance/report', { title: `Attendance Report - ${course?.code || ''}`, report, course });
  } catch (e) { next(e); }
}

module.exports = { index, markForm, markSubmit, myAttendance, courseReport };

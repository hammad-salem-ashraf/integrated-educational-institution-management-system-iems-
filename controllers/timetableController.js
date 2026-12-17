const { Timetable, Course, Staff, Classroom, AcademicYear, Semester, CourseAssignment } = require('../models');
const { hasConflict, studentTimetable } = require('../services/academicService');
const { DAYS } = require('../utils/constants');
const { Op } = require('sequelize');

async function index(req, res, next) {
  try {
    const entries = await Timetable.findAll({
      include: [
        { model: Course, attributes: ['code', 'title'] },
        { model: Staff, attributes: ['firstName', 'lastName'] },
        { model: Classroom, attributes: ['name'] },
      ],
      order: [['dayOfWeek', 'ASC'], ['startTime', 'ASC']],
    });
    res.render('academics/timetable/index', {
      title: 'Timetable', entries, days: DAYS,
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
      staff: await Staff.findAll({ where: { status: 'Active' }, order: [['lastName', 'ASC']] }),
      classrooms: await Classroom.findAll({ order: [['name', 'ASC']] }),
      academicYears: await AcademicYear.findAll({ order: [['name', 'DESC']] }),
      semesters: await Semester.findAll({ order: [['sequence', 'ASC']] }),
    });
  } catch (e) { next(e); }
}

async function create(req, res, next) {
  try {
    const { courseId, staffId, classroomId, studentId, dayOfWeek, startTime, endTime, academicYearId, semesterId, type } = req.body;
    const check = await hasConflict({ staffId, classroomId, studentId, dayOfWeek: parseInt(dayOfWeek), startTime, endTime });
    if (check.conflict) {
      req.flash('error', 'Schedule conflict detected for lecturer, room, or student.');
      return res.redirect('/timetable');
    }
    await Timetable.create({
      courseId: courseId || null, staffId: staffId || null, classroomId: classroomId || null,
      studentId: studentId || null, dayOfWeek: parseInt(dayOfWeek), startTime, endTime,
      academicYearId: academicYearId || null, semesterId: semesterId || null, type: type || 'Lecture',
    });
    req.flash('success', 'Timetable entry created.');
    res.redirect('/timetable');
  } catch (e) { next(e); }
}

async function update(req, res, next) {
  try {
    const entry = await Timetable.findByPk(req.params.id);
    if (!entry) { req.flash('error', 'Entry not found.'); return res.redirect('/timetable'); }
    const b = req.body;
    const check = await hasConflict({
      staffId: b.staffId || null, classroomId: b.classroomId || null, studentId: b.studentId || null,
      dayOfWeek: parseInt(b.dayOfWeek), startTime: b.startTime, endTime: b.endTime, excludeId: entry.id,
    });
    if (check.conflict) { req.flash('error', 'Schedule conflict detected.'); return res.redirect('/timetable'); }
    await entry.update({
      courseId: b.courseId || null, staffId: b.staffId || null, classroomId: b.classroomId || null,
      studentId: b.studentId || null, dayOfWeek: parseInt(b.dayOfWeek), startTime: b.startTime, endTime: b.endTime,
      academicYearId: b.academicYearId || null, semesterId: b.semesterId || null, type: b.type || 'Lecture',
    });
    req.flash('success', 'Timetable entry updated.');
    res.redirect('/timetable');
  } catch (e) { next(e); }
}

async function remove(req, res, next) {
  try {
    await Timetable.destroy({ where: { id: req.params.id } });
    req.flash('success', 'Entry deleted.');
    res.redirect('/timetable');
  } catch (e) { next(e); }
}

// Student's personal timetable view
async function myTimetable(req, res, next) {
  try {
    const { Student } = require('../models');
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile.'); return res.redirect('/dashboard'); }
    const entries = await studentTimetable(student.id, req.query.year, req.query.semester);
    const withCourse = await Timetable.findAll({
      where: { id: { [Op.in]: entries.map(e => e.id) } },
      include: [
        { model: Course, attributes: ['code', 'title'] },
        { model: Staff, attributes: ['firstName', 'lastName'] },
        { model: Classroom, attributes: ['name'] },
      ],
      order: [['dayOfWeek', 'ASC'], ['startTime', 'ASC']],
    });
    res.render('academics/timetable/my', { title: 'My Timetable', entries: withCourse, days: DAYS });
  } catch (e) { next(e); }
}

module.exports = { index, create, update, remove, myTimetable };

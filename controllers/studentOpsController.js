const {
  Student, Enrollment, CourseRegistration, Course, AcademicYear, Semester, Program,
  CourseAssignment, Staff, Result, sequelize,
} = require('../models');
const { Op } = require('sequelize');
const { notify } = require('../services/notificationService');
const { calculateCGPA } = require('../services/gradingService');

// Enroll student into academic year+semester
async function enroll(req, res, next) {
  try {
    const { studentId, academicYearId, semesterId, programId } = req.body;
    const existing = await Enrollment.findOne({ where: { studentId, academicYearId, semesterId } });
    if (existing) { req.flash('error', 'Student already enrolled for that semester.'); return res.redirect('back'); }
    await Enrollment.create({ studentId, academicYearId, semesterId, programId, status: 'Registered' });
    req.flash('success', 'Student enrolled.');
    res.redirect('/students');
  } catch (e) { next(e); }
}

// List enrollments for a student
async function studentEnrollments(req, res, next) {
  try {
    const student = await Student.findByPk(req.params.id, { include: [{ model: Program }] });
    const enrollments = await Enrollment.findAll({
      where: { studentId: student.id },
      include: [{ model: AcademicYear }, { model: Semester }],
      order: [['id', 'DESC']],
    });
    const [academicYearsList, semestersList, programsList] = await Promise.all([
      AcademicYear.findAll({ order: [['name', 'DESC']] }),
      Semester.findAll({ order: [['sequence', 'ASC']] }),
      Program.findAll({ order: [['name', 'ASC']] }),
    ]);
    res.render('students/enrollments', {
      title: `Enrollments - ${student.firstName} ${student.lastName}`, student, enrollments,
      academicYearsList, semestersList, programsList,
    });
  } catch (e) { next(e); }
}

// Show course registration page for a student (admin/registrar view)
async function showRegistration(req, res, next) {
  try {
    const student = await Student.findByPk(req.params.id, {
      include: [{ model: Program, include: [{ model: require('../models').Department }] }],
    });
    const [courses, regs, years, semesters] = await Promise.all([
      Course.findAll({ where: { isActive: true }, include: [{ model: Program, attributes: ['id', 'name'] }], order: [['code', 'ASC']] }),
      CourseRegistration.findAll({ where: { studentId: student.id }, include: [{ model: Course }] }),
      AcademicYear.findAll({ order: [['name', 'DESC']] }),
      Semester.findAll({ order: [['sequence', 'ASC']] }),
    ]);
    res.render('students/registration', {
      title: `Course Registration - ${student.firstName} ${student.lastName}`,
      student, courses, regs, academicYears: years, semesters,
    });
  } catch (e) { next(e); }
}

// Register student for a course (with program/prerequisite checks)
async function registerCourse(req, res, next) {
  try {
    const { studentId, courseId, academicYearId, semesterId } = req.body;
    const student = await Student.findByPk(studentId);
    const course = await Course.findByPk(courseId, {
      include: [{ model: Course, as: 'prerequisites', attributes: ['id', 'code', 'title'] }],
    });
    if (!student || !course) { req.flash('error', 'Student or course not found.'); return res.redirect('back'); }

    // Business rule: course must belong to student's program (if restricted) or same department
    if (course.programId && student.programId && course.programId !== student.programId) {
      req.flash('error', 'Course is not part of the student\'s program.');
      return res.redirect('back');
    }

    // Prerequisite check: student must have completed (passed) prerequisites
    const prereqs = course.prerequisites || [];
    for (const p of prereqs) {
      const completed = await CourseRegistration.findOne({
        where: { studentId, courseId: p.id, status: 'Completed', grade: { [Op.ne]: 'F' } },
      });
      if (!completed) {
        req.flash('error', `Prerequisite not met: ${p.code} ${p.title}`);
        return res.redirect('back');
      }
    }

    // Capacity check
    const enrolled = await CourseRegistration.count({ where: { courseId, status: 'Registered' } });
    if (enrolled >= (course.enrollmentLimit || 60)) {
      req.flash('error', 'Course enrollment limit reached.');
      return res.redirect('back');
    }

    const dup = await CourseRegistration.findOne({ where: { studentId, courseId, academicYearId, semesterId, status: 'Registered' } });
    if (dup) { req.flash('error', 'Already registered for this course.'); return res.redirect('back'); }

    await CourseRegistration.create({ studentId, courseId, academicYearId, semesterId, status: 'Registered' });
    req.flash('success', `Registered for ${course.code} ${course.title}.`);
    res.redirect(`/students/${studentId}/register`);
  } catch (e) { next(e); }
}

async function dropCourse(req, res, next) {
  try {
    const reg = await CourseRegistration.findByPk(req.params.regId);
    if (!reg) { req.flash('error', 'Registration not found.'); return res.redirect('back'); }
    await reg.update({ status: 'Dropped' });
    req.flash('success', 'Course dropped.');
    res.redirect(`/students/${reg.studentId}/register`);
  } catch (e) { next(e); }
}

// Student's own dashboard registration (self-service)
async function myRegistration(req, res, next) {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id }, include: [{ model: Program }] });
    if (!student) { req.flash('error', 'No student profile linked.'); return res.redirect('/dashboard'); }
    const [courses, regs, years, semesters] = await Promise.all([
      Course.findAll({ where: { isActive: true }, order: [['code', 'ASC']] }),
      CourseRegistration.findAll({ where: { studentId: student.id }, include: [{ model: Course }] }),
      AcademicYear.findAll({ order: [['name', 'DESC']] }),
      Semester.findAll({ order: [['sequence', 'ASC']] }),
    ]);
    res.render('students/my-registration', {
      title: 'My Course Registration', student, courses, regs, academicYears: years, semesters,
    });
  } catch (e) { next(e); }
}

// Student results view
async function myResults(req, res, next) {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile linked.'); return res.redirect('/dashboard'); }
    const results = await Result.findAll({
      where: { studentId: student.id, status: 'Published' },
      include: [{ model: Course }],
      order: [['id', 'DESC']],
    });
    const cgpa = calculateCGPA(results.map(r => ({ ...r.toJSON(), creditUnits: r.creditUnits || r.Course?.creditUnits })));
    res.render('students/my-results', { title: 'My Results', student, results, cgpa });
  } catch (e) { next(e); }
}

module.exports = { enroll, studentEnrollments, showRegistration, registerCourse, dropCourse, myRegistration, myResults };

const { Examination, ExamResult, Result, Course, Student, CourseRegistration, sequelize } = require('../models');
const { computeGrade, calculateCGPA } = require('../services/gradingService');
const { notify } = require('../services/notificationService');
const { Op } = require('sequelize');

// ---------- Examinations ----------

async function examsIndex(req, res, next) {
  try {
    const exams = await Examination.findAll({
      include: [{ model: Course, attributes: ['code', 'title'] }],
      order: [['examDate', 'ASC']],
    });
    res.render('examinations/index', {
      title: 'Examinations', exams,
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
    });
  } catch (e) { next(e); }
}

async function createExam(req, res, next) {
  try {
    await Examination.create({
      courseId: req.body.courseId,
      title: req.body.title,
      type: req.body.type || 'Final',
      examDate: req.body.examDate || null,
      startTime: req.body.startTime || null,
      endTime: req.body.endTime || null,
      roomId: req.body.roomId || null,
      invigilatorId: req.body.invigilatorId || null,
      maxScore: req.body.maxScore || 100,
      academicYearId: req.body.academicYearId || null,
      semesterId: req.body.semesterId || null,
    });
    req.flash('success', 'Examination created.');
    res.redirect('/examinations');
  } catch (e) { next(e); }
}

async function deleteExam(req, res, next) {
  try {
    await Examination.destroy({ where: { id: req.params.id } });
    req.flash('success', 'Examination deleted.');
    res.redirect('/examinations');
  } catch (e) { next(e); }
}

// Marks entry form: list registered students for the exam's course
async function marksForm(req, res, next) {
  try {
    const exam = await Examination.findByPk(req.params.id, { include: [{ model: Course }] });
    if (!exam) { req.flash('error', 'Exam not found.'); return res.redirect('/examinations'); }
    const regs = await CourseRegistration.findAll({
      where: { courseId: exam.courseId, status: 'Registered' },
      include: [{ model: Student, attributes: ['id', 'firstName', 'lastName', 'studentNumber'] }],
    });
    const existing = await ExamResult.findAll({ where: { examinationId: exam.id } });
    const map = {};
    existing.forEach(r => { map[r.studentId] = r; });
    res.render('examinations/marks', {
      title: `Marks - ${exam.title}`, exam,
      students: regs.map(r => ({ ...r.Student.toJSON(), result: map[r.studentId] || null })),
    });
  } catch (e) { next(e); }
}

async function marksSubmit(req, res, next) {
  try {
    const exam = await Examination.findByPk(req.params.id);
    const marks = {};
    for (const [k, v] of Object.entries(req.body)) {
      const sid = k.replace(/^mark_/, '');
      if (k.startsWith('mark_') && /^\d+$/.test(sid)) marks[sid] = v;
    }
    const t = await sequelize.transaction();
    try {
      for (const [studentId, marksObtained] of Object.entries(marks)) {
        if (marksObtained === '' || marksObtained === undefined) continue;
        const { grade } = computeGrade(marksObtained);
        await ExamResult.upsert({
          examinationId: exam.id, studentId: parseInt(studentId),
          marksObtained, grade, status: 'Draft', enteredBy: req.user.id,
        }, { transaction: t });
      }
      await t.commit();
    } catch (e) { await t.rollback(); throw e; }
    req.flash('success', 'Marks saved as draft.');
    res.redirect(`/examinations/${exam.id}/results`);
  } catch (e) { next(e); }
}

// ---------- Results workflow ----------

async function examResults(req, res, next) {
  try {
    const exam = await Examination.findByPk(req.params.id, { include: [{ model: Course, attributes: ['code', 'title'] }] });
    const results = await ExamResult.findAll({
      where: { examinationId: exam.id },
      include: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
      order: [['studentId', 'ASC']],
    });
    results.forEach(r => { r.dataValues.gradePoint = computeGrade(r.marksObtained).gradePoint; });
    res.render('examinations/results', { title: `Results - ${exam.title}`, exam, results });
  } catch (e) { next(e); }
}

// Verify draft results (exam officer)
async function verifyResults(req, res, next) {
  try {
    const exam = await Examination.findByPk(req.params.id);
    await ExamResult.update(
      { status: 'Verified', verifiedBy: req.user.id },
      { where: { examinationId: exam.id, status: 'Draft' } }
    );
    req.flash('success', 'Results verified.');
    res.redirect(`/examinations/${exam.id}/results`);
  } catch (e) { next(e); }
}

// Publish verified results -> also write into Result records per course registration
async function publishResults(req, res, next) {
  try {
    const exam = await Examination.findByPk(req.params.id);
    const results = await ExamResult.findAll({ where: { examinationId: exam.id, status: 'Verified' } });
    const t = await sequelize.transaction();
    try {
      for (const r of results) {
        const { grade, gradePoint } = computeGrade(r.marksObtained);
        // Find or create the semester Result row for student+course
        const reg = await CourseRegistration.findOne({
          where: { studentId: r.studentId, courseId: exam.courseId },
          transaction: t,
        });
        const resultWhere = {
          studentId: r.studentId, courseId: exam.courseId,
          academicYearId: exam.academicYearId, semesterId: exam.semesterId,
        };
        const existing = await Result.findOne({ where: resultWhere, transaction: t });
        const score = parseFloat(r.marksObtained);
        if (existing) {
          await existing.update({ examScore: score, grade, gradePoint, status: 'Published' }, { transaction: t });
        } else {
          await Result.create({
            ...resultWhere, examScore: score, grade, gradePoint,
            creditUnits: exam.Course?.creditUnits || 3, status: 'Published',
          }, { transaction: t });
        }
        // mark course registration completed if passed
        if (reg && gradePoint > 0) await reg.update({ status: 'Completed', grade }, { transaction: t });
        // notify student
        const student = await Student.findByPk(r.studentId, { transaction: t });
        if (student?.userId) {
          notify(student.userId, 'Exam Result Published',
            `Your result for ${exam.title} is now available.`, { link: '/my-results' });
        }
      }
      await ExamResult.update({ status: 'Published' }, { where: { examinationId: exam.id, status: 'Verified' }, transaction: t });
      await t.commit();
    } catch (e) { await t.rollback(); throw e; }
    req.flash('success', 'Results published.');
    res.redirect(`/examinations/${exam.id}/results`);
  } catch (e) { next(e); }
}

// All results browser (admin/exam officer)
async function resultsIndex(req, res, next) {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;
    const results = await Result.findAll({
      where,
      include: [
        { model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] },
        { model: Course, attributes: ['code', 'title'] },
      ],
      order: [['id', 'DESC']],
      limit: 200,
    });
    res.render('examinations/all-results', { title: 'All Results', results, filters: req.query });
  } catch (e) { next(e); }
}

module.exports = {
  examsIndex, createExam, deleteExam, marksForm, marksSubmit,
  examResults, verifyResults, publishResults, resultsIndex,
};

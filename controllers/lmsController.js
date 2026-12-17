const { Material, Assignment, AssignmentSubmission, Course, Student, CourseRegistration, User, Staff } = require('../models');
const { uploadSingle } = require('../middleware/uploadMiddleware');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

// ---------- Materials ----------

async function materialsIndex(req, res, next) {
  try {
    const courseId = req.query.courseId;
    const where = courseId ? { courseId: parseInt(courseId) } : {};
    const materials = await Material.findAll({
      where, include: [{ model: Course, attributes: ['code', 'title'] }],
      order: [['id', 'DESC']],
    });
    res.render('lms/materials', {
      title: 'Learning Materials', materials,
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
      courseId: courseId || '',
    });
  } catch (e) { next(e); }
}

const uploadMaterial = [uploadSingle('file'), async (req, res, next) => {
  try {
    await Material.create({
      courseId: req.body.courseId,
      title: req.body.title,
      description: req.body.description,
      type: req.body.type || 'Document',
      filePath: req.file ? `/uploads/${req.file.filename}` : req.body.filePath || null,
      uploadedBy: req.user.id,
    });
    req.flash('success', 'Material uploaded.');
    res.redirect('/lms/materials');
  } catch (e) { next(e); }
}];

async function deleteMaterial(req, res, next) {
  try {
    const m = await Material.findByPk(req.params.id);
    if (m && m.filePath) {
      const fp = path.join(__dirname, '..', 'public', m.filePath);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await Material.destroy({ where: { id: req.params.id } });
    req.flash('success', 'Material deleted.');
    res.redirect('/lms/materials');
  } catch (e) { next(e); }
}

// ---------- Assignments ----------

async function assignmentsIndex(req, res, next) {
  try {
    const courseId = req.query.courseId;
    const where = courseId ? { courseId: parseInt(courseId) } : {};
    const assignments = await Assignment.findAll({
      where, include: [{ model: Course, attributes: ['code', 'title'] }],
      order: [['dueDate', 'ASC']],
    });
    res.render('lms/assignments', {
      title: 'Assignments', assignments,
      courses: await Course.findAll({ order: [['code', 'ASC']] }),
      courseId: courseId || '',
    });
  } catch (e) { next(e); }
}

async function createAssignment(req, res, next) {
  try {
    await Assignment.create({
      courseId: req.body.courseId,
      title: req.body.title,
      description: req.body.description,
      instructions: req.body.instructions,
      maxScore: req.body.maxScore || 100,
      dueDate: req.body.dueDate || null,
      createdBy: req.user.id,
      isPublished: req.body.isPublished !== 'off',
    });
    req.flash('success', 'Assignment created.');
    res.redirect('/lms/assignments');
  } catch (e) { next(e); }
}

async function editAssignment(req, res, next) {
  try {
    const a = await Assignment.findByPk(req.params.id);
    if (!a) { req.flash('error', 'Not found.'); return res.redirect('/lms/assignments'); }
    await a.update({
      title: req.body.title, description: req.body.description, instructions: req.body.instructions,
      maxScore: req.body.maxScore, dueDate: req.body.dueDate || null, isPublished: req.body.isPublished !== 'off',
    });
    req.flash('success', 'Assignment updated.');
    res.redirect('/lms/assignments');
  } catch (e) { next(e); }
}

async function deleteAssignment(req, res, next) {
  try {
    await Assignment.destroy({ where: { id: req.params.id } });
    req.flash('success', 'Assignment deleted.');
    res.redirect('/lms/assignments');
  } catch (e) { next(e); }
}

// Submissions for an assignment
async function submissions(req, res, next) {
  try {
    const assignment = await Assignment.findByPk(req.params.id, { include: [{ model: Course, attributes: ['code', 'title'] }] });
    if (!assignment) { req.flash('error', 'Assignment not found.'); return res.redirect('/lms/assignments'); }
    const subs = await AssignmentSubmission.findAll({
      where: { assignmentId: assignment.id },
      include: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
      order: [['submittedAt', 'DESC']],
    });
    res.render('lms/submissions', { title: `Submissions - ${assignment.title}`, assignment, subs });
  } catch (e) { next(e); }
}

const submitAssignment = [uploadSingle('file'), async (req, res, next) => {
  try {
    const { Student } = require('../models');
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile.'); return res.redirect('/dashboard'); }
    const assignment = await Assignment.findByPk(req.params.id);
    if (!assignment) { req.flash('error', 'Assignment not found.'); return res.redirect('/dashboard'); }
    const late = assignment.dueDate && new Date() > new Date(assignment.dueDate);
    const existing = await AssignmentSubmission.findOne({ where: { assignmentId: assignment.id, studentId: student.id } });
    const data = {
      filePath: req.file ? `/uploads/${req.file.filename}` : null,
      textAnswer: req.body.textAnswer || null,
      submittedAt: new Date(),
      status: late ? 'Late' : 'Submitted',
    };
    if (existing) await existing.update(data);
    else await AssignmentSubmission.create({ assignmentId: assignment.id, studentId: student.id, ...data });
    req.flash('success', late ? 'Submitted late.' : 'Assignment submitted.');
    res.redirect('/lms/my-assignments');
  } catch (e) { next(e); }
}];

// Student's assignment list
async function myAssignments(req, res, next) {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });
    if (!student) { req.flash('error', 'No student profile.'); return res.redirect('/dashboard'); }
    const assignments = await Assignment.findAll({
      where: { isPublished: true },
      include: [{ model: Course, attributes: ['code', 'title'] }],
      order: [['dueDate', 'ASC']],
    });
    const subs = await AssignmentSubmission.findAll({ where: { studentId: student.id } });
    const subMap = {};
    subs.forEach(s => { subMap[s.assignmentId] = s; });
    res.render('lms/my-assignments', { title: 'My Assignments', assignments, subMap, student });
  } catch (e) { next(e); }
}

// Grade a submission
async function gradeSubmission(req, res, next) {
  try {
    const sub = await AssignmentSubmission.findByPk(req.params.subId);
    if (!sub) { req.flash('error', 'Submission not found.'); return res.redirect('back'); }
    await sub.update({ score: req.body.score, feedback: req.body.feedback, status: 'Graded' });
    req.flash('success', 'Submission graded.');
    res.redirect(`/lms/assignments/${sub.assignmentId}/submissions`);
  } catch (e) { next(e); }
}

module.exports = {
  materialsIndex, uploadMaterial, deleteMaterial,
  assignmentsIndex, createAssignment, editAssignment, deleteAssignment,
  submissions, submitAssignment, myAssignments, gradeSubmission,
};

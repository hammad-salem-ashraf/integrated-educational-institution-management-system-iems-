const {
  Student, Staff, Faculty, Department, Program, Course, Enrollment, CourseRegistration,
  Payment, Invoice, LibraryBook, BookLoan, Room, Hostel, Attendance, Result, GraduationRecord,
  ResearchProject, Internship, User, sequelize, Equipment, Laboratory,
} = require('../models');
const { Op, fn, col, literal } = require('sequelize');

async function studentsByProgram(req, res, next) {
  try {
    const data = await Student.findAll({
      attributes: ['programId', [fn('COUNT', col('Student.id')), 'count']],
      include: [{
        model: Program,
        attributes: ['name', 'code'],
        required: false,
      }],
      group: ['programId', 'Program.id'],
      raw: false,
    });
    res.json(data.map(d => ({
      program: d.Program?.name || 'Unassigned',
      programCode: d.Program?.code || '-',
      count: parseInt(d.dataValues.count) || 0,
    })));
  } catch (e) { next(e); }
}

async function financeSummary(req, res, next) {
  try {
    const [totalInvoiced, totalCollected, totalOutstanding, paymentCount] = await Promise.all([
      Invoice.sum('amount'), Payment.sum('amount', { where: { status: 'Completed' } }),
      Invoice.sum('amount', { where: { status: { [Op.ne]: 'Paid' } } }),
      Payment.count(),
    ]);
    const byMethod = await Payment.findAll({
      attributes: ['method', [fn('SUM', col('amount')), 'total'], [fn('COUNT', col('id')), 'count']],
      group: ['method'], raw: true,
    });
    const recent = await Payment.findAll({
      order: [['id', 'DESC']], limit: 20,
      include: [{ model: Student, attributes: ['firstName', 'lastName', 'studentNumber'] }],
    });
    res.render('reports/finance', {
      title: 'Financial Report', totalInvoiced, totalCollected, totalOutstanding,
      paymentCount, byMethod, recent,
    });
  } catch (e) { next(e); }
}

async function enrollmentReport(req, res, next) {
  try {
    const byFaculty = await sequelize.query(`
      SELECT f.name AS faculty, COUNT(DISTINCT s.id) AS students
      FROM students s
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      JOIN faculties f ON f.id = d.faculty_id
      GROUP BY f.id, f.name ORDER BY students DESC`, { type: sequelize.QueryTypes.SELECT });
    const byDepartment = await sequelize.query(`
      SELECT d.name AS department, COUNT(s.id) AS students
      FROM students s JOIN programs p ON p.id = s.program_id JOIN departments d ON d.id = p.department_id
      GROUP BY d.id, d.name ORDER BY students DESC`, { type: sequelize.QueryTypes.SELECT });
    const byYear = await sequelize.query(`
      SELECT ay.name AS year, COUNT(e.id) AS enrollments
      FROM enrollments e JOIN academic_years ay ON ay.id = e.academic_year_id
      GROUP BY ay.id, ay.name ORDER BY ay.name DESC`, { type: sequelize.QueryTypes.SELECT });
    res.render('reports/enrollment', { title: 'Enrollment Report', byFaculty, byDepartment, byYear });
  } catch (e) { next(e); }
}

async function academicPerformance(req, res, next) {
  try {
    const gradeDist = await Result.findAll({
      attributes: ['grade', [fn('COUNT', col('id')), 'count']],
      where: { status: 'Published' },
      group: ['grade'], raw: true,
    });
    const topCourses = await sequelize.query(`
      SELECT c.code, c.title, AVG(r.total_score) AS avgScore
      FROM courses c JOIN results r ON r.course_id = c.id
      GROUP BY c.id, c.code, c.title ORDER BY avgScore DESC LIMIT 10`,
      { type: sequelize.QueryTypes.SELECT });
    const attendanceStats = await sequelize.query(`
      SELECT status, COUNT(*) AS count FROM attendances GROUP BY status`, { type: sequelize.QueryTypes.SELECT });
    res.render('reports/academic', { title: 'Academic Performance', gradeDist, topCourses, attendanceStats });
  } catch (e) { next(e); }
}

async function operationalReport(req, res, next) {
  try {
    const [books, loans, rooms, hostels, labs, equipment, research, internships, graduates] = await Promise.all([
      LibraryBook.count(), BookLoan.count({ where: { status: 'Borrowed' } }),
      Room.count(), Hostel.count(), require('../models').Laboratory.count(), Equipment.count(),
      ResearchProject.count(), Internship.count(), GraduationRecord.count({ where: { status: 'Graduated' } }),
    ]);
    const hostelOccupancy = await sequelize.query(`
      SELECT h.name, SUM(r.occupied) AS occupied, SUM(r.capacity) AS capacity
      FROM rooms r JOIN hostels h ON h.id = r.hostel_id GROUP BY h.id, h.name`, { type: sequelize.QueryTypes.SELECT });
    res.render('reports/operational', {
      title: 'Operational Report', books, loans, rooms, hostels, labs, equipment,
      research, internships, graduates, hostelOccupancy,
    });
  } catch (e) { next(e); }
}

async function auditReport(req, res, next) {
  try {
    const { AuditLog } = require('../models');
    const logs = await AuditLog.findAll({ order: [['id', 'DESC']], limit: 200 });
    res.render('reports/audit', { title: 'Audit Log', logs });
  } catch (e) { next(e); }
}

module.exports = { studentsByProgram, financeSummary, enrollmentReport, academicPerformance, operationalReport, auditReport };

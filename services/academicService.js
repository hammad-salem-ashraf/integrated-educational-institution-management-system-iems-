const { Timetable, CourseAssignment, Student, CourseRegistration, Enrollment } = require('../models');
const { Op } = require('sequelize');

// Detect timetable conflicts for a lecturer, classroom, or student on same day overlapping time.
async function hasConflict({ staffId, classroomId, studentId, dayOfWeek, startTime, endTime, excludeId }) {
  const where = {
    dayOfWeek,
    [Op.or]: [
      // overlap: existing.start < new.end AND existing.end > new.start
      { startTime: { [Op.lt]: endTime }, endTime: { [Op.gt]: startTime } },
    ],
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const checks = [];
  if (staffId) checks.push({ ...where, staffId });
  if (classroomId) checks.push({ ...where, classroomId });
  if (studentId) checks.push({ ...where, studentId });

  for (const cond of checks) {
    const clash = await Timetable.findOne({ where: cond });
    if (clash) return { conflict: true, clash };
  }
  return { conflict: false };
}

// Get all timetable entries for a student across enrolled courses
async function studentTimetable(studentId, academicYearId, semesterId) {
  const where = { studentId, status: 'Registered' };
  if (academicYearId) where.academicYearId = academicYearId;
  if (semesterId) where.semesterId = semesterId;
  const regs = await CourseRegistration.findAll({ where, attributes: ['courseId'] });
  const courseIds = regs.map(r => r.courseId);
  if (!courseIds.length) return [];
  return Timetable.findAll({
    where: { courseId: { [Op.in]: courseIds } },
    order: [['dayOfWeek', 'ASC'], ['startTime', 'ASC']],
  });
}

module.exports = { hasConflict, studentTimetable };

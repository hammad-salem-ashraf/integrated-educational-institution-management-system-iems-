const { gradeFor } = require('../utils/constants');

// Compute grade/point for a numeric score using the institutional scale
function computeGrade(score) {
  if (score === null || score === undefined || score === '') return { grade: null, gradePoint: null };
  const g = gradeFor(score);
  return { grade: g.grade, gradePoint: g.point };
}

// Calculate CGPA from an array of {totalScore, creditUnits}
function calculateCGPA(results) {
  let totalPoints = 0, totalCredits = 0;
  results.forEach(r => {
    const credits = parseFloat(r.creditUnits || r.Course?.creditUnits || 0);
    const score = parseFloat(r.totalScore);
    if (!credits || Number.isNaN(score)) return;
    const { gradePoint } = gradeFor(score);
    totalPoints += gradePoint * credits;
    totalCredits += credits;
  });
  if (!totalCredits) return null;
  return (totalPoints / totalCredits).toFixed(2);
}

module.exports = { computeGrade, calculateCGPA };

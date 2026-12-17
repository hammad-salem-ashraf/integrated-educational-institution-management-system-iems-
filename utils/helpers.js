const bcrypt = require('bcryptjs');

async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function generateStudentNumber(seq) {
  return `IEMS/STU/${new Date().getFullYear()}/${String(seq).padStart(4, '0')}`;
}

function generateStaffNumber(seq) {
  return `IEMS/STA/${new Date().getFullYear()}/${String(seq).padStart(4, '0')}`;
}

function generateInvoiceNumber(seq) {
  return `INV-${new Date().getFullYear()}-${String(seq).padStart(6, '0')}`;
}

function generateApplicationNumber(seq) {
  return `APP-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`;
}

function paginate(query, defaultLimit = 15) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, parseInt(query.limit, 10) || defaultLimit);
  return { page, limit, offset: (page - 1) * limit };
}

function pickBody(req, fields) {
  const out = {};
  fields.forEach(f => { if (req.body[f] !== undefined) out[f] = req.body[f]; });
  return out;
}

function toInt(v) { const n = parseInt(v, 10); return Number.isNaN(n) ? null : n; }

module.exports = {
  hashPassword, comparePassword,
  generateStudentNumber, generateStaffNumber,
  generateInvoiceNumber, generateApplicationNumber,
  paginate, pickBody, toInt,
};

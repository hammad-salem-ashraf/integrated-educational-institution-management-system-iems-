// Generic CRUD controller factory for simple modules.
// Renders shared data-driven templates: crud/index and crud/form.
const { Op } = require('sequelize');
const { paginate } = require('../utils/helpers');

const TEXTAREA_FIELDS = new Set(['description', 'body', 'instructions', 'reason', 'comments', 'evaluation', 'feedback', 'qualifications', 'address', 'reviewNotes', 'textAnswer']);
const DATE_FIELDS = new Set(['dateOfBirth', 'admissionDate', 'hireDate', 'startDate', 'endDate', 'dueDate', 'examDate', 'borrowedAt', 'returnedAt', 'checkIn', 'checkOut', 'publishedAt', 'graduationDate', 'closingDate', 'purchaseDate', 'generatedAt', 'submittedAt', 'paidAt']);
const BOOLEAN_FIELDS = new Set(['isActive', 'isCurrent', 'isPublished', 'clearanceAcademic', 'clearanceFinancial', 'clearanceLibrary', 'isRead']);
const NUMBER_FIELDS = new Set(['creditUnits', 'amount', 'discount', 'capacity', 'copiesTotal', 'copiesAvailable', 'occupied', 'durationYears', 'currentYear', 'currentSemester', 'sequence', 'semester', 'enrollmentLimit', 'maxScore', 'month', 'year', 'rating', 'graduationYear', 'basicSalary', 'allowances', 'deductions', 'netSalary', 'fine', 'score', 'marksObtained']);

function humanize(s) {
  return s.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()).trim();
}

function fieldType(name) {
  if (BOOLEAN_FIELDS.has(name)) return 'checkbox';
  if (TEXTAREA_FIELDS.has(name)) return 'textarea';
  if (DATE_FIELDS.has(name)) return 'date';
  if (/Time$|^startTime$|^endTime$|checkIn$|checkOut$/.test(name) && !DATE_FIELDS.has(name)) return 'time';
  if (NUMBER_FIELDS.has(name) || name.endsWith('Id') === false && /^(amount|score|count|qty|no)/i.test(name)) return 'number';
  if (name.endsWith('Id')) return 'select';
  if (name === 'email' || name.endsWith('Email')) return 'email';
  if (name === 'password') return 'password';
  return 'text';
}

function moduleCrud(Model, opts = {}) {
  const {
    fields = [], title = 'Records', viewPath = 'crud',
    includes = [], listIncludes = includes,
    searchFields = [], beforeCreate = null, beforeUpdate = null, afterCreate = null,
    extraListData = () => ({}), extraFormData = async () => ({}),
    basePath = null,
  } = opts;

  const listBase = basePath || `/${viewPath.split('/').pop()}`;

  // Build field specs for the generic form
  function buildFields() {
    return fields.map(name => ({ name, label: humanize(name), type: fieldType(name), required: false }));
  }

  // Pick display columns: prefer human-friendly scalar fields
  function buildColumns() {
    const preferred = ['name', 'title', 'code', 'studentNumber', 'staffNumber', 'firstName', 'lastName', 'email', 'status', 'type', 'date', 'amount', 'applicationNumber', 'invoiceNumber', 'isbn', 'roomNumber', 'username'];
    const cols = [];
    fields.forEach(f => {
      if (f.endsWith('Id') || TEXTAREA_FIELDS.has(f) || f === 'password') return;
      if (preferred.includes(f) || cols.length < 4) cols.push({ key: f, label: humanize(f) });
    });
    // ensure at least a couple of columns
    if (cols.length < 2) fields.filter(f => !f.endsWith('Id')).slice(0, 4).forEach(f => cols.push({ key: f, label: humanize(f) }));
    return cols.slice(0, 6);
  }

  async function index(req, res, next) {
    try {
      const { page, limit, offset } = paginate(req.query);
      const where = {};
      if (req.query.q && searchFields.length) {
        where[Op.or] = searchFields.map(f => ({ [f]: { [Op.like]: `%${req.query.q}%` } }));
      }
      const { rows, count } = await Model.findAndCountAll({
        where, include: listIncludes, limit, offset, order: [['id', 'DESC']],
      });
      res.render('crud/index', {
        title, records: rows.map(r => r.toJSON({ include: listIncludes })),
        count, page, limit, totalPages: Math.ceil(count / limit),
        q: req.query.q || '', columns: buildColumns(),
        createPath: `${listBase}/create`, editPath: `${listBase}/:id/edit`, deletePath: `${listBase}/:id/delete`,
        listBase, modelName: Model.name, ...extraListData(req),
      });
    } catch (e) { next(e); }
  }

  async function showCreate(req, res, next) {
    try {
      const extra = await extraFormData(req);
      res.render('crud/form', {
        title: `Add ${title}`, record: {}, mode: 'create',
        fields: buildFields(), basePath: listBase, action: listBase,
        selectOptions: extra, ...extra,
      });
    } catch (e) { next(e); }
  }

  async function create(req, res, next) {
    try {
      const data = pickFields(req.body, fields);
      if (beforeCreate) await beforeCreate(data, req, Model);
      const created = await Model.create(data);
      if (afterCreate) await afterCreate(created, data, req);
      req.flash('success', `${title} created successfully.`);
      res.redirect(listBase);
    } catch (e) { next(e); }
  }

  async function showEdit(req, res, next) {
    try {
      const record = await Model.findByPk(req.params.id, { include: includes });
      if (!record) { req.flash('error', 'Record not found.'); return res.redirect(listBase); }
      const extra = await extraFormData(req);
      res.render('crud/form', {
        title: `Edit ${title}`, record: record.toJSON({ include: includes }), mode: 'edit',
        fields: buildFields(), basePath: listBase, action: `${listBase}/${record.id}`,
        selectOptions: extra, ...extra,
      });
    } catch (e) { next(e); }
  }

  async function update(req, res, next) {
    try {
      const record = await Model.findByPk(req.params.id);
      if (!record) { req.flash('error', 'Record not found.'); return res.redirect(listBase); }
      const data = pickFields(req.body, fields);
      if (beforeUpdate) await beforeUpdate(record, data, req);
      await record.update(data);
      req.flash('success', `${title} updated successfully.`);
      res.redirect(listBase);
    } catch (e) { next(e); }
  }

  async function remove(req, res, next) {
    try {
      const record = await Model.findByPk(req.params.id);
      if (!record) { req.flash('error', 'Record not found.'); return res.redirect(listBase); }
      await record.destroy();
      req.flash('success', `${title} deleted.`);
      res.redirect(listBase);
    } catch (e) { next(e); }
  }

  function pickFields(body, fields) {
    const out = {};
    fields.forEach(f => {
      let v = body[f];
      if (BOOLEAN_FIELDS.has(f)) { out[f] = v === 'on' || v === 'true' || v === true; return; }
      if (v === '' || v === 'undefined' || v === undefined) v = null;
      out[f] = v;
    });
    return out;
  }

  return { index, showCreate, create, showEdit, update, remove };
}

module.exports = { moduleCrud };

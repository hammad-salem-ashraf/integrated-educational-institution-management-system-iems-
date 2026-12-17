const { body, param, query } = require('express-validator');

const common = {
  requiredString: (field, label) => body(field).trim().notEmpty().withMessage(`${label || field} is required`).isLength({ max: 255 }),
  optionalString: (field) => body(field).trim().optional({ values: 'falsy' }).isLength({ max: 1000 }),
  email: (field = 'email', label = 'Email') => body(field).trim().isEmail().withMessage(`${label} must be valid`),
  intId: (paramName = 'id') => param(paramName).isInt({ min: 1 }).withMessage('Invalid ID'),
};

const rules = {
  login: [
    body('username').optional({ values: 'falsy' }).trim(),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email'),
    body('password').notEmpty().withMessage('Password is required'),
    body().custom((_, { req }) => req.body.username || req.body.email)
      .withMessage('Email or username is required'),
  ],
  createUser: [
    common.requiredString('username', 'Username'),
    common.email('email'),
    common.requiredString('firstName', 'First name'),
    common.requiredString('lastName', 'Last name'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('roleIds').optional({ values: 'falsy' }).isArray(),
  ],
  register: [
    body('fullName').trim().notEmpty().withMessage('Full name is required').isLength({ max: 120 }),
    common.email('email'),
    body('phone').trim().optional({ values: 'falsy' }).isLength({ max: 30 }),
    body('accountType').optional({ values: 'falsy' }).isIn(['student', 'faculty', 'lecturer', 'registrar', 'finance', 'librarian', 'hr', 'exam']),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
    body('terms').equals('on').withMessage('You must accept the Terms and Conditions'),
  ],
  forgotPassword: [common.email('email')],
  resetPassword: [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('confirmPassword').custom((v, { req }) => v === req.body.password).withMessage('Passwords do not match'),
  ],
  student: [
    common.requiredString('firstName', 'First name'),
    common.requiredString('lastName', 'Last name'),
    common.requiredString('studentNumber', 'Student number'),
    body('programId').optional({ values: 'falsy' }).isInt(),
    body('departmentId').optional({ values: 'falsy' }).isInt(),
  ],
  course: [
    common.requiredString('code', 'Course code'),
    common.requiredString('title', 'Course title'),
    body('creditUnits').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  ],
};

module.exports = { common, rules };

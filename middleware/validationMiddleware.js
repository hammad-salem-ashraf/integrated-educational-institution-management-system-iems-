const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  // For HTML forms: flash errors and redirect back; for JSON: return errors
  const accept = req.get('Accept') || '';
  if (accept.includes('application/json')) {
    return res.status(422).json({ success: false, errors: errors.array() });
  }
  errors.array().forEach(e => req.flash('error', e.msg));
  req.flash('formData', req.body);
  return res.redirect('back');
}

module.exports = { validate };

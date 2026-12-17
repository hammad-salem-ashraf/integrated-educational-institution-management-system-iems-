const { sequelize } = require('../models');

// 404 handler
function notFound(req, res) {
  res.status(404).render('errors/404', { title: 'Page Not Found', layout: false });
}

// Central error handler
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);

  // Sequelize validation / constraint errors
  if (err.name === 'SequelizeUniqueConstraintError') {
    const msg = err.errors.map(e => `${e.path} already exists`).join(', ');
    req.flash('error', msg);
    return res.redirect('back');
  }
  if (err.name === 'SequelizeValidationError') {
    err.errors.forEach(e => req.flash('error', e.message));
    return res.redirect('back');
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    req.flash('error', 'Operation failed: related record does not exist or is in use.');
    return res.redirect('back');
  }

  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).render('errors/500', {
    title: 'Server Error',
    layout: false,
    error: process.env.NODE_ENV === 'development' ? err : null,
  });
}

module.exports = { notFound, errorHandler };

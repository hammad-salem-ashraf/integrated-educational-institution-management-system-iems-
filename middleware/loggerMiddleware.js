const morgan = require('morgan');
const { AuditLog } = require('../models');

// HTTP request logging
const httpLogger = morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev');

// Application action logger -> writes to audit_logs for mutating actions
function auditLogger(action, moduleName) {
  return function (req, res, next) {
    const originalJson = res.json.bind(res);
    res.on('finish', () => {
      if (res.statusCode < 400 && req.method !== 'GET') {
        AuditLog.create({
          userId: req.session?.userId || null,
          username: req.user ? `${req.user.firstName} ${req.user.lastName}` : null,
          action,
          module: moduleName,
          recordId: req.params.id ? String(req.params.id) : null,
          details: `${req.method} ${req.originalUrl}`,
        }).catch(() => {});
      }
    });
    next();
  };
}

module.exports = { httpLogger, auditLogger };

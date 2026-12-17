// Permission check: permission('module','action')
// Super Administrator role bypasses permission checks.
function permission(moduleName, action) {
  return function (req, res, next) {
    const roles = req.userRoleSlugs || [];
    if (roles.includes('super-admin') || roles.includes('super_administrator')) return next();
    const perms = req.userPermissions || new Set();
    if (perms.has(`${moduleName}:${action}`) || perms.has(`${moduleName}:*`) || perms.has('*:*')) {
      return next();
    }
    req.flash('error', `Access denied: missing permission ${moduleName}:${action}`);
    return res.redirect('/dashboard');
  };
}

// Any-of permission check: anyPermission([['module','action'], ...])
function anyPermission(checks) {
  return function (req, res, next) {
    const roles = req.userRoleSlugs || [];
    if (roles.includes('super-admin') || roles.includes('super_administrator')) return next();
    const perms = req.userPermissions || new Set();
    const ok = checks.some(([m, a]) => perms.has(`${m}:${a}`) || perms.has(`${m}:*`));
    if (ok) return next();
    req.flash('error', 'Access denied.');
    return res.redirect('/dashboard');
  };
}

module.exports = { permission, anyPermission };

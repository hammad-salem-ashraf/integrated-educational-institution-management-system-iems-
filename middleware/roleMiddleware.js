// Redirect to login if not authenticated
function isAuthenticated(req, res, next) {
  if (!req.session.userId) {
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/auth/login');
  }
  next();
}

// Optionally restrict to authenticated role slugs
function hasRole(...slugs) {
  return function (req, res, next) {
    const roles = req.userRoleSlugs || [];
    if (roles.some(r => slugs.includes(r))) return next();
    req.flash('error', 'You do not have permission to access that page.');
    return res.redirect(req.session.userId ? '/dashboard' : '/auth/login');
  };
}

module.exports = { isAuthenticated, hasRole };

const { User, Role, Permission, RolePermission, UserRole } = require('../models');

// Ensure req.user has roles + permissions loaded. Run after session auth check.
async function loadUserContext(req, res, next) {
  try {
    if (!req.session.userId) return next();
    const user = await User.findByPk(req.session.userId, {
      include: [{
        model: Role,
        through: { attributes: [] },
        include: [{ model: Permission, through: { attributes: [] } }],
      }],
    });
    if (!user || !user.isActive) {
      req.session.destroy(() => {});
      return res.redirect('/auth/login');
    }
    req.user = user;
    req.userRoles = user.Roles.map(r => r.name);
    req.userRoleSlugs = user.Roles.map(r => r.slug);
    const permSet = new Set();
    user.Roles.forEach(r => (r.Permissions || []).forEach(p => permSet.add(`${p.module}:${p.action}`)));
    req.userPermissions = permSet;
    res.locals.user = user;
    res.locals.userRoles = req.userRoles;
    res.locals.userPermissions = req.userPermissions;
    res.locals.currentPath = req.path;
    next();
  } catch (err) { next(err); }
}

module.exports = { loadUserContext };

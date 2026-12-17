const { User, Role, Permission, RolePermission, UserRole, SystemSetting, LoginHistory, AuditLog, Student, Staff } = require('../models');
const { hashPassword } = require('../utils/helpers');
const { Op } = require('sequelize');

// ---------- Users ----------

async function usersIndex(req, res, next) {
  try {
    const users = await User.findAll({
      include: [{ model: Role, through: { attributes: [] } }],
      order: [['id', 'DESC']],
    });
    res.render('admin/users', { title: 'User Management', users, roles: await Role.findAll({ order: [['name', 'ASC']] }) });
  } catch (e) { next(e); }
}

async function createUser(req, res, next) {
  try {
    const { username, email, password, firstName, lastName, phone, roleIds, isActive } = req.body;
    const user = await User.create({
      username, email, firstName, lastName, phone,
      password: await hashPassword(password || 'password123'),
      isActive: isActive === 'on' || isActive === 'true' || isActive === undefined ? true : false,
    });
    if (roleIds) await user.setRoles(Array.isArray(roleIds) ? roleIds : [roleIds]);
    req.flash('success', `User ${username} created.`);
    res.redirect('/admin/users');
  } catch (e) { next(e); }
}

async function editUserForm(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id, { include: [{ model: Role, through: { attributes: [] } }] });
    if (!user) { req.flash('error', 'User not found.'); return res.redirect('/admin/users'); }
    res.render('admin/user-form', {
      title: 'Edit User', user,
      roles: await Role.findAll({ order: [['name', 'ASC']] }),
      mode: 'edit',
    });
  } catch (e) { next(e); }
}

async function updateUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) { req.flash('error', 'User not found.'); return res.redirect('/admin/users'); }
    const { username, email, firstName, lastName, phone, roleIds, isActive, password } = req.body;
    const data = { username, email, firstName, lastName, phone, isActive: isActive === 'on' || isActive === 'true' };
    if (password && password.length >= 6) data.password = await hashPassword(password);
    await user.update(data);
    if (roleIds !== undefined) await user.setRoles(Array.isArray(roleIds) ? roleIds : roleIds ? [roleIds] : []);
    req.flash('success', 'User updated.');
    res.redirect('/admin/users');
  } catch (e) { next(e); }
}

async function toggleUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (user) { await user.update({ isActive: !user.isActive }); req.flash('success', `User ${user.isActive ? 'activated' : 'deactivated'}.`); }
    res.redirect('/admin/users');
  } catch (e) { next(e); }
}

async function deleteUser(req, res, next) {
  try {
    const user = await User.findByPk(req.params.id);
    if (user && user.id !== req.user.id) {
      await user.destroy();
      req.flash('success', 'User deleted.');
    } else {
      req.flash('error', 'Cannot delete this user.');
    }
    res.redirect('/admin/users');
  } catch (e) { next(e); }
}

// ---------- Roles & Permissions ----------

async function rolesIndex(req, res, next) {
  try {
    const roles = await Role.findAll({
      include: [{ model: Permission, through: { attributes: [] } }],
      order: [['name', 'ASC']],
    });
    res.render('admin/roles', { title: 'Roles & Permissions', roles });
  } catch (e) { next(e); }
}

async function createRole(req, res, next) {
  try {
    const { name, slug, description } = req.body;
    const role = await Role.create({ name, slug: slug || name.toLowerCase().replace(/\s+/g, '-'), description });
    if (req.body.permissionIds) {
      await role.setPermissions(Array.isArray(req.body.permissionIds) ? req.body.permissionIds : [req.body.permissionIds]);
    }
    req.flash('success', 'Role created.');
    res.redirect('/admin/roles');
  } catch (e) { next(e); }
}

async function editRoleForm(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id, { include: [{ model: Permission, through: { attributes: [] } }] });
    if (!role) { req.flash('error', 'Role not found.'); return res.redirect('/admin/roles'); }
    const permissions = await Permission.findAll({ order: [['module', 'ASC'], ['action', 'ASC']] });
    const grouped = {};
    permissions.forEach(p => { (grouped[p.module] = grouped[p.module] || []).push(p); });
    res.render('admin/role-form', { title: 'Edit Role', role, grouped, mode: 'edit' });
  } catch (e) { next(e); }
}

async function updateRole(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) { req.flash('error', 'Role not found.'); return res.redirect('/admin/roles'); }
    await role.update({ name: req.body.name, description: req.body.description });
    const pids = req.body.permissionIds ? (Array.isArray(req.body.permissionIds) ? req.body.permissionIds : [req.body.permissionIds]) : [];
    await role.setPermissions(pids);
    req.flash('success', 'Role updated.');
    res.redirect('/admin/roles');
  } catch (e) { next(e); }
}

async function deleteRole(req, res, next) {
  try {
    const role = await Role.findByPk(req.params.id);
    if (role && !['super-admin', 'student', 'lecturer'].includes(role.slug)) {
      await role.destroy();
      req.flash('success', 'Role deleted.');
    } else {
      req.flash('error', 'This role cannot be deleted.');
    }
    res.redirect('/admin/roles');
  } catch (e) { next(e); }
}

// ---------- Settings ----------

async function settingsIndex(req, res, next) {
  try {
    const settings = await SystemSetting.findAll({ order: [['group', 'ASC'], ['key', 'ASC']] });
    const grouped = {};
    settings.forEach(s => { (grouped[s.group] = grouped[s.group] || []).push(s); });
    res.render('admin/settings', { title: 'System Settings', grouped });
  } catch (e) { next(e); }
}

async function updateSettings(req, res, next) {
  try {
    for (const [key, value] of Object.entries(req.body)) {
      if (key === '_csrf') continue;
      await SystemSetting.upsert({ key, value, group: req.body._group || 'general' });
    }
    req.flash('success', 'Settings saved.');
    res.redirect('/admin/settings');
  } catch (e) { next(e); }
}

async function addSetting(req, res, next) {
  try {
    await SystemSetting.create({ key: req.body.key, value: req.body.value, group: req.body.group || 'general' });
    req.flash('success', 'Setting added.');
    res.redirect('/admin/settings');
  } catch (e) { next(e); }
}

// ---------- Audit & logins ----------

async function auditIndex(req, res, next) {
  try {
    const { page = 1 } = req.query;
    const limit = 30, offset = (page - 1) * limit;
    const { rows, count } = await AuditLog.findAndCountAll({
      limit, offset, order: [['id', 'DESC']],
      where: req.query.module ? { module: req.query.module } : {},
    });
    res.render('admin/audit', { title: 'Audit Logs', logs: rows, count, page, totalPages: Math.ceil(count / limit) });
  } catch (e) { next(e); }
}

async function loginHistory(req, res, next) {
  try {
    const { page = 1 } = req.query;
    const limit = 30, offset = (page - 1) * limit;
    const { rows, count } = await LoginHistory.findAndCountAll({
      limit, offset, order: [['id', 'DESC']],
      include: [{ model: User, attributes: ['username', 'firstName', 'lastName'], required: false }],
    });
    res.render('admin/logins', { title: 'Login History', logs: rows, count, page, totalPages: Math.ceil(count / limit) });
  } catch (e) { next(e); }
}

module.exports = {
  usersIndex, createUser, editUserForm, updateUser, toggleUser, deleteUser,
  rolesIndex, createRole, editRoleForm, updateRole, deleteRole,
  settingsIndex, updateSettings, addSetting, auditIndex, loginHistory,
};

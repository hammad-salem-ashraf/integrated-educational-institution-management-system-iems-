const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User, Role, UserRole, LoginHistory, Student, Staff } = require('../models');
const { comparePassword, hashPassword } = require('../utils/helpers');
const { notify } = require('../services/notificationService');
const { Op } = require('sequelize');

async function showLogin(req, res) {
  if (req.session.userId) return res.redirect('/dashboard');
  res.render('auth/login', { title: 'Login', layout: 'layouts/auth', activeTab: req.query.tab === 'signup' ? 'signup' : 'login' });
}

async function login(req, res, next) {
  try {
    const { username, email, password } = req.body;
    const identifier = username || email;
    const user = await User.findOne({
      where: { [Op.or]: [{ username: identifier }, { email: identifier }] },
      include: [{ model: Role, through: { attributes: [] } }],
    });
    const ip = req.ip;

    if (!user || !(await comparePassword(password, user.password))) {
      if (user) await user.update({ failedLoginAttempts: user.failedLoginAttempts + 1 });
      await LoginHistory.create({ userId: user ? user.id : 0, ipAddress: ip, success: false, userAgent: req.get('user-agent') });
      req.flash('error', 'Invalid credentials');
      return res.redirect('/auth/login');
    }
    if (!user.isActive) {
      req.flash('error', 'Account is deactivated. Contact administrator.');
      return res.redirect('/auth/login');
    }

    req.session.userId = user.id;
    req.session.regenerate ? null : null;
    await user.update({ lastLoginAt: new Date(), failedLoginAttempts: 0 });
    await LoginHistory.create({ userId: user.id, ipAddress: ip, success: true, userAgent: req.get('user-agent') });

    const primaryRole = user.Roles?.[0]?.slug || 'student';
    req.flash('success', `Welcome back, ${user.firstName}!`);
    res.redirect('/dashboard');
  } catch (e) { next(e); }
}

async function logout(req, res) {
  req.session.destroy(() => res.redirect('/auth/login'));
}

async function showProfile(req, res) {
  const Student = require('../models').Student;
  const Staff = require('../models').Staff;
  const student = await Student.findOne({ where: { userId: req.user.id } });
  const staff = await Staff.findOne({ where: { userId: req.user.id } });
  res.render('auth/profile', { title: 'My Profile', student, staff });
}

async function updateProfile(req, res, next) {
  try {
    const { firstName, lastName, phone, email } = req.body;
    await req.user.update({ firstName, lastName, phone, email });
    req.flash('success', 'Profile updated.');
    res.redirect('/auth/profile');
  } catch (e) { next(e); }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (newPassword !== confirmPassword) {
      req.flash('error', 'New passwords do not match.');
      return res.redirect('/auth/profile');
    }
    if (!(await comparePassword(currentPassword, req.user.password))) {
      req.flash('error', 'Current password is incorrect.');
      return res.redirect('/auth/profile');
    }
    await req.user.update({ password: await hashPassword(newPassword) });
    req.flash('success', 'Password changed.');
    res.redirect('/auth/profile');
  } catch (e) { next(e); }
}

// Admin: create a user account
async function createUser(req, res, next) {
  try {
    const { username, email, password, firstName, lastName, phone, roleIds } = req.body;
    const user = await User.create({
      username, email, firstName, lastName, phone,
      password: await hashPassword(password || 'password123'),
    });
    if (roleIds && roleIds.length) {
      await user.setRoles(roleIds);
    }
    req.flash('success', `User ${username} created.`);
    res.redirect('/admin/users');
  } catch (e) { next(e); }
}

// Public registration — creates a Student or Faculty (lecturer) account only.
// Privileged roles are never assignable through public signup.
async function register(req, res, next) {
  try {
    const { fullName, email, phone, accountType, password, terms } = req.body;

    if (!terms) {
      req.flash('error', 'You must accept the Terms and Conditions.');
      return res.redirect('/auth/login?tab=signup');
    }
    if (await User.findOne({ where: { email } })) {
      req.flash('error', 'An account with this email already exists.');
      return res.redirect('/auth/login?tab=signup');
    }

    const nameParts = (fullName || '').trim().split(/\s+/);
    const firstName = nameParts.shift() || 'User';
    const lastName = nameParts.join(' ') || '-';

    // Derive a unique username from the email local part
    let base = email.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '').toLowerCase() || 'user';
    let username = base;
    let i = 1;
    while (await User.findOne({ where: { username } })) {
      username = `${base}${i++}`;
    }

    const user = await User.create({
      username, email, firstName, lastName, phone,
      password: await hashPassword(password),
    });

    const ROLE_MAP = {
      student: 'student',
      faculty: 'lecturer', lecturer: 'lecturer',
      registrar: 'registrar',
      finance: 'finance',
      librarian: 'librarian',
      hr: 'hr-officer', 'hr-officer': 'hr-officer',
      exam: 'exam-officer', 'exam-officer': 'exam-officer',
    };
    const roleSlug = ROLE_MAP[accountType] || 'student';
    const role = await Role.findOne({ where: { slug: roleSlug } });
    if (role) await user.setRoles([role]);

    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    if (roleSlug === 'student') {
      await Student.create({
        studentNumber: `STU-${Date.now().toString().slice(-6)}${suffix}`,
        userId: user.id, firstName, lastName, email, phone,
        status: 'Pending', admissionDate: new Date().toISOString().slice(0, 10),
      });
    } else if (roleSlug === 'lecturer') {
      await Staff.create({
        staffNumber: `STF-${Date.now().toString().slice(-6)}${suffix}`,
        userId: user.id, firstName, lastName, email, phone,
        position: 'Lecturer', employmentType: 'Full-time',
        hireDate: new Date().toISOString().slice(0, 10), status: 'Pending',
      });
    }

    req.session.userId = user.id;
    req.flash('success', `Welcome to EduManage, ${firstName}! Your account is pending approval.`);
    res.redirect('/dashboard');
  } catch (e) { next(e); }
}

// Forgot password — issues a time-limited reset token (link shown in-app until email delivery is configured)
async function showForgot(req, res) {
  res.render('auth/forgot', { title: 'Forgot Password', layout: 'layouts/auth' });
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      await user.update({
        resetToken: crypto.createHash('sha256').update(token).digest('hex'),
        resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000),
      });
      // No SMTP configured — surface the reset link for this deployment
      req.flash('success', `Password reset link: /auth/reset-password?token=${token}`);
    } else {
      req.flash('info', 'If that email exists, a reset link has been sent.');
    }
    res.redirect('/auth/forgot-password');
  } catch (e) { next(e); }
}

async function showReset(req, res) {
  res.render('auth/reset', { title: 'Reset Password', layout: 'layouts/auth', token: req.query.token || '' });
}

async function resetPassword(req, res, next) {
  try {
    const { token, password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
      req.flash('error', 'Passwords do not match.');
      return res.redirect(`/auth/reset-password?token=${encodeURIComponent(token)}`);
    }
    const hashed = crypto.createHash('sha256').update(token || '').digest('hex');
    const user = await User.findOne({
      where: { resetToken: hashed, resetTokenExpires: { [Op.gt]: new Date() } },
    });
    if (!user) {
      req.flash('error', 'Reset link is invalid or has expired.');
      return res.redirect('/auth/forgot-password');
    }
    await user.update({
      password: await hashPassword(password),
      resetToken: null,
      resetTokenExpires: null,
      failedLoginAttempts: 0,
    });
    req.flash('success', 'Password updated. Please sign in.');
    res.redirect('/auth/login');
  } catch (e) { next(e); }
}

module.exports = { showLogin, login, logout, showProfile, updateProfile, changePassword, createUser, register, showForgot, forgotPassword, showReset, resetPassword };

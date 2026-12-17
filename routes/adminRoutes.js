const express = require('express');
const router = express.Router();
const { isAuthenticated } = require('../middleware/roleMiddleware');
const { permission } = require('../middleware/permissionMiddleware');
const comm = require('../controllers/communicationController');
const reports = require('../controllers/reportController');
const admin = require('../controllers/adminController');

router.use(isAuthenticated);

// Notifications & messages
router.get('/notifications', comm.notificationsIndex);
router.get('/notifications/:id/read', comm.markRead);
router.get('/notifications/read-all', comm.markAllReadReq);
router.get('/messages', comm.messagesIndex);
router.post('/messages', comm.sendMessage);
router.get('/messages/:id', comm.viewMessage);
router.get('/announcements', comm.announcementsFeed);
router.post('/announcements/publish', permission('communication', 'create'), comm.publishAnnouncement);

// Reports
router.get('/reports/finance', permission('reports', 'read'), reports.financeSummary);
router.get('/reports/enrollment', permission('reports', 'read'), reports.enrollmentReport);
router.get('/reports/academic', permission('reports', 'read'), reports.academicPerformance);
router.get('/reports/operational', permission('reports', 'read'), reports.operationalReport);
router.get('/reports/audit', permission('reports', 'read'), reports.auditReport);
router.get('/reports/students-by-program', permission('reports', 'read'), reports.studentsByProgram);

// Admin
router.get('/admin/users', permission('admin', 'read'), admin.usersIndex);
router.post('/admin/users', permission('admin', 'create'), admin.createUser);
router.get('/admin/users/:id/edit', permission('admin', 'update'), admin.editUserForm);
router.post('/admin/users/:id', permission('admin', 'update'), admin.updateUser);
router.post('/admin/users/:id/toggle', permission('admin', 'update'), admin.toggleUser);
router.post('/admin/users/:id/delete', permission('admin', 'delete'), admin.deleteUser);

router.get('/admin/roles', permission('admin', 'read'), admin.rolesIndex);
router.post('/admin/roles', permission('admin', 'create'), admin.createRole);
router.get('/admin/roles/:id/edit', permission('admin', 'update'), admin.editRoleForm);
router.post('/admin/roles/:id', permission('admin', 'update'), admin.updateRole);
router.post('/admin/roles/:id/delete', permission('admin', 'delete'), admin.deleteRole);

router.get('/admin/settings', permission('admin', 'read'), admin.settingsIndex);
router.post('/admin/settings', permission('admin', 'update'), admin.updateSettings);
router.post('/admin/settings/add', permission('admin', 'create'), admin.addSetting);

router.get('/admin/audit', permission('admin', 'read'), admin.auditIndex);
router.get('/admin/logins', permission('admin', 'read'), admin.loginHistory);

module.exports = router;

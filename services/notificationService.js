const { Notification } = require('../models');

async function notify(userId, title, message, opts = {}) {
  try {
    await Notification.create({
      userId,
      title,
      message,
      type: opts.type || 'info',
      link: opts.link || null,
    });
  } catch (e) { console.error('notify error', e.message); }
}

async function notifyRoleUsers(sequelize, roleSlug, title, message, opts = {}) {
  try {
    const users = await sequelize.query(
      `SELECT u.id FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE r.slug = :slug AND u.is_active = 1`,
      { replacements: { slug: roleSlug }, type: sequelize.QueryTypes.SELECT }
    );
    await Promise.all(users.map(u => notify(u.id, title, message, opts)));
  } catch (e) { console.error('notifyRoleUsers error', e.message); }
}

async function unreadCount(userId) {
  return Notification.count({ where: { userId, isRead: false } });
}

async function markAllRead(userId) {
  await Notification.update({ isRead: true }, { where: { userId, isRead: false } });
}

module.exports = { notify, notifyRoleUsers, unreadCount, markAllRead };

const { Notification, Announcement, Message, User } = require('../models');
const { notifyRoleUsers, markAllRead } = require('../services/notificationService');
const { Op } = require('sequelize');

async function notificationsIndex(req, res, next) {
  try {
    const notifications = await Notification.findAll({
      where: { userId: req.user.id },
      order: [['id', 'DESC']], limit: 100,
    });
    res.render('communication/notifications', { title: 'Notifications', notifications });
  } catch (e) { next(e); }
}

async function markRead(req, res, next) {
  try {
    await Notification.update({ isRead: true }, { where: { id: req.params.id, userId: req.user.id } });
    res.redirect('/notifications');
  } catch (e) { next(e); }
}

async function markAllReadReq(req, res, next) {
  try {
    await markAllRead(req.user.id);
    req.flash('success', 'All notifications marked as read.');
    res.redirect('/notifications');
  } catch (e) { next(e); }
}

// Send a direct message
async function sendMessage(req, res, next) {
  try {
    const { receiverId, subject, body } = req.body;
    await Message.create({ senderId: req.user.id, receiverId, subject, body });
    const { notify } = require('../services/notificationService');
    await notify(parseInt(receiverId), 'New Message', subject || 'You have a new message', { link: '/messages' });
    req.flash('success', 'Message sent.');
    res.redirect('/messages');
  } catch (e) { next(e); }
}

// Inbox: messages sent/received
async function messagesIndex(req, res, next) {
  try {
    const [sent, received] = await Promise.all([
      Message.findAll({
        where: { senderId: req.user.id },
        include: [{ model: User, as: 'receiver', attributes: ['firstName', 'lastName', 'username'] }],
        order: [['id', 'DESC']], limit: 50,
      }),
      Message.findAll({
        where: { receiverId: req.user.id },
        include: [{ model: User, as: 'sender', attributes: ['firstName', 'lastName', 'username'] }],
        order: [['id', 'DESC']], limit: 50,
      }),
    ]);
    res.render('communication/inbox', {
      title: 'Messages', sent, received,
      users: await User.findAll({ where: { isActive: true, id: { [Op.ne]: req.user.id } }, order: [['firstName', 'ASC']] }),
    });
  } catch (e) { next(e); }
}

async function viewMessage(req, res, next) {
  try {
    const msg = await Message.findByPk(req.params.id, {
      include: [
        { model: User, as: 'sender', attributes: ['firstName', 'lastName'] },
        { model: User, as: 'receiver', attributes: ['firstName', 'lastName'] },
      ],
    });
    if (!msg) { req.flash('error', 'Message not found.'); return res.redirect('/messages'); }
    if (msg.receiverId === req.user.id) await msg.update({ isRead: true });
    res.render('communication/message', { title: msg.subject || 'Message', msg });
  } catch (e) { next(e); }
}

// Publish announcement + notify relevant users
async function publishAnnouncement(req, res, next) {
  try {
    const { title, body, scope, scopeId, priority, expiresAt } = req.body;
    const ann = await Announcement.create({
      title, body, scope: scope || 'Institution', scopeId: scopeId || null,
      priority: priority || 'Normal', expiresAt: expiresAt || null, createdBy: req.user.id,
    });
    // Notify all active users for institution scope (simple approach)
    if ((scope || 'Institution') === 'Institution') {
      const users = await User.findAll({ where: { isActive: true }, attributes: ['id'] });
      const { notify } = require('../services/notificationService');
      await Promise.all(users.map(u => notify(u.id, `Announcement: ${title}`, body?.slice(0, 200), { link: '/announcements', type: 'info' })));
    }
    req.flash('success', 'Announcement published.');
    res.redirect('/announcements');
  } catch (e) { next(e); }
}

// Public announcements feed
async function announcementsFeed(req, res, next) {
  try {
    const anns = await Announcement.findAll({
      where: {
        [Op.or]: [{ expiresAt: null }, { expiresAt: { [Op.gt]: new Date() } }],
      },
      order: [['priority', 'DESC'], ['publishedAt', 'DESC']],
      limit: 50,
    });
    res.render('communication/announcements-feed', { title: 'Announcements', announcements: anns });
  } catch (e) { next(e); }
}

module.exports = {
  notificationsIndex, markRead, markAllReadReq,
  sendMessage, messagesIndex, viewMessage,
  publishAnnouncement, announcementsFeed,
};

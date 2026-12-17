const session = require('express-session');

module.exports = session({
  name: process.env.SESSION_NAME || 'iems.sid',
  secret: process.env.SESSION_SECRET || 'iem-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
  },
});

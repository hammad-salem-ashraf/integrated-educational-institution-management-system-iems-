const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { rules } = require('../middleware/validationSchemas');
const { validate } = require('../middleware/validationMiddleware');
const { isAuthenticated } = require('../middleware/roleMiddleware');
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many login attempts, try again later.' });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many attempts, try again later.' });

router.get('/login', auth.showLogin);
router.post('/login', loginLimiter, rules.login, validate, auth.login);
router.post('/register', authLimiter, rules.register, validate, auth.register);
router.get('/forgot-password', auth.showForgot);
router.post('/forgot-password', authLimiter, rules.forgotPassword, validate, auth.forgotPassword);
router.get('/reset-password', auth.showReset);
router.post('/reset-password', authLimiter, rules.resetPassword, validate, auth.resetPassword);
router.get('/logout', auth.logout);

router.use(isAuthenticated);
router.get('/profile', auth.showProfile);
router.post('/profile', auth.updateProfile);
router.post('/profile/password', auth.changePassword);

module.exports = router;

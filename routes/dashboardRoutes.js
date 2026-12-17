const express = require('express');
const path = require('path');
const { isAuthenticated } = require('../middleware/roleMiddleware');
const { dashboard } = require('../controllers/dashboardController');

const router = express.Router();
router.get('/', (req, res) => res.redirect(req.session.userId ? '/dashboard' : '/auth/login'));
router.get('/dashboard', isAuthenticated, dashboard);

module.exports = router;

require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const flash = require('connect-flash');
const methodOverride = require('method-override');

const appConfig = require('./config/appConfig');
const sessionMiddleware = require('./config/session');
const { sequelize } = require('./models');
const { httpLogger } = require('./middleware/loggerMiddleware');
const { loadUserContext } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Security & parsing
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// Session & flash
app.use(sessionMiddleware);
app.use(flash());

// Logging
app.use(httpLogger);

// View engine
const expressLayouts = require('express-ejs-layouts');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layouts/main');
app.use(expressLayouts);

// Globals for all views
app.use((req, res, next) => {
  res.locals.appName = appConfig.appName;
  res.locals.appShortName = appConfig.appShortName;
  res.locals.institutionName = appConfig.institutionName;
  res.locals.flashSuccess = req.flash('success');
  res.locals.flashError = req.flash('error');
  res.locals.flashInfo = req.flash('info');
  res.locals.formData = req.flash('formData')[0] || {};
  next();
});

// Load user context (roles/permissions) for every request
app.use(loadUserContext);

// Routes
app.use('/', require('./routes/dashboardRoutes'));
app.use('/auth', require('./routes/authRoutes'));
app.get('/', (req, res) => res.redirect(req.session.userId ? '/dashboard' : '/auth/login'));
app.use('/', require('./routes/moduleRoutes'));
app.use('/', require('./routes/opsRoutes'));
app.use('/', require('./routes/adminRoutes'));

// Errors
app.use(notFound);
app.use(errorHandler);

// Start
const PORT = appConfig.port;
sequelize.authenticate()
  .then(() => {
    console.log('Database connected.');
    return sequelize.sync({ alter: false });
  })
  .then(() => {
    app.listen(PORT, () => console.log(`${appConfig.appName} running at http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('Failed to start:', err.message);
    console.error('Make sure MySQL is running and .env is configured. See .env.example.');
    process.exit(1);
  });

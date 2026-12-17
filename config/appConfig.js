require('dotenv').config();

module.exports = {
  appName: process.env.APP_NAME || 'Integrated Educational Institution Management System',
  appShortName: process.env.APP_SHORT_NAME || 'IEMS',
  institutionName: process.env.INSTITUTION_NAME || '',
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
};

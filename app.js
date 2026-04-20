require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const expressLayouts = require('express-ejs-layouts');
const flash = require('express-flash');
const methodOverride = require('method-override');
const path = require('path');

const app = express();

// Database
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/adlinkfly')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'adlinkfly-secret-2024',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/adlinkfly'
  }),
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use(flash());

// Load user middleware
app.use(async (req, res, next) => {
  res.locals.success_msg = req.flash('success');
  res.locals.error_msg = req.flash('error');
  if (req.session.userId) {
    try {
      const User = require('./models/User');
      const user = await User.findById(req.session.userId);
      req.user = user;
      res.locals.currentUser = user;
    } catch (e) {
      req.session.destroy();
    }
  } else {
    res.locals.currentUser = null;
  }
  next();
});

// Routes
app.use('/', require('./routes/auth'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/links', require('./routes/links'));
app.use('/statistics', require('./routes/statistics'));
app.use('/tools', require('./routes/tools'));
app.use('/api/v2', require('./routes/apiRoute'));
app.use('/withdraw', require('./routes/withdraw'));
app.use('/referrals', require('./routes/referrals'));
app.use('/settings', require('./routes/settings'));
app.use('/admin', require('./routes/admin'));
app.use('/', require('./routes/redirect')); // must be last

// For local dev
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Server: http://localhost:${PORT}`);
  });
}

// Vercel serverless export
module.exports = app;

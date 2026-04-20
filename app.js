require('dotenv').config();
const express = require('express');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
const flash = require('express-flash');
const methodOverride = require('method-override');
const path = require('path');

// Firebase session store
const FirebaseStore = require('connect-session-firebase')(session);
const admin = require('firebase-admin');

const app = express();

// ─── Firebase Init ────────────────────────────────────────────────────────────
let firebaseApp;
if (!admin.apps.length) {
  let serviceAccount;
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  } else {
    try {
      serviceAccount = require('./firebase-service-account.json');
    } catch (e) {
      console.error('❌ Firebase credentials missing!');
      console.error('   Set FIREBASE_SERVICE_ACCOUNT env var or provide firebase-service-account.json');
      process.exit(1);
    }
  }
  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: process.env.FIREBASE_DATABASE_URL
  });
  console.log('✅ Firebase Connected');
} else {
  firebaseApp = admin.app();
}

// ─── View Engine ──────────────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));

// ─── Session (Firebase-backed) ───────────────────────────────────────────────
app.use(session({
  store: new FirebaseStore({
    database: admin.database()
  }),
  secret: process.env.SESSION_SECRET || 'adlinkfly-firebase-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 } // 7 days
}));

app.use(flash());

// ─── Load User ────────────────────────────────────────────────────────────────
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

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/',            require('./routes/auth'));
app.use('/dashboard',   require('./routes/dashboard'));
app.use('/links',       require('./routes/links'));
app.use('/statistics',  require('./routes/statistics'));
app.use('/tools',       require('./routes/tools'));
app.use('/api/v2',      require('./routes/apiRoute'));
app.use('/withdraw',    require('./routes/withdraw'));
app.use('/referrals',   require('./routes/referrals'));
app.use('/settings',    require('./routes/settings'));
app.use('/admin',       require('./routes/admin'));
app.use('/',            require('./routes/redirect')); // must be last

// ─── Local Server ─────────────────────────────────────────────────────────────
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Server: http://localhost:${PORT}`);
  });
}

module.exports = app;

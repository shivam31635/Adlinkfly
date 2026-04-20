const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { redirectIfAuth, requireAuth } = require('../middleware/auth');

router.get('/', (req, res) => {
  if (req.session.userId) return res.redirect('/dashboard');
  res.render('home', { layout: 'layouts/auth', title: 'AdLinkFly - Monetized URL Shortener' });
});

router.get('/register', redirectIfAuth, (req, res) => {
  res.render('auth/register', { layout: 'layouts/auth', title: 'Register' });
});

router.post('/register', redirectIfAuth, async (req, res) => {
  try {
    const { username, email, password, password2, ref } = req.body;

    if (!username || !email || !password) {
      req.flash('error', 'All fields are required');
      return res.redirect('/register');
    }
    if (password !== password2) {
      req.flash('error', 'Passwords do not match');
      return res.redirect('/register');
    }
    if (password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters');
      return res.redirect('/register');
    }

    const existingByEmail = await User.findOne({ email });
    const existingByUsername = await User.findOne({ username });
    if (existingByEmail || existingByUsername) {
      req.flash('error', 'Email or username already in use');
      return res.redirect('/register');
    }

    const userData = { username, email, password };

    if (ref) {
      const referrer = await User.findOne({ referralCode: ref });
      if (referrer) userData.referredBy = referrer._id;
    }

    const user = await User.create(userData);
    req.session.userId = user._id;
    req.flash('success', 'Welcome to AdLinkFly!');
    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed');
    res.redirect('/register');
  }
});

router.get('/login', redirectIfAuth, (req, res) => {
  res.render('auth/login', { layout: 'layouts/auth', title: 'Login' });
});

router.post('/login', redirectIfAuth, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      req.flash('error', 'All fields are required');
      return res.redirect('/login');
    }

    // Try email first, then username
    let user = await User.findOne({ email: email.toLowerCase() });
    if (!user) user = await User.findOne({ username: email });

    if (!user || !(await User.comparePassword(user, password))) {
      req.flash('error', 'Invalid credentials');
      return res.redirect('/login');
    }
    if (!user.isActive) {
      req.flash('error', 'Your account has been suspended');
      return res.redirect('/login');
    }

    req.session.userId = user._id;
    req.flash('success', `Welcome back, ${user.username}!`);
    res.redirect('/dashboard');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Login failed');
    res.redirect('/login');
  }
});

router.get('/logout', requireAuth, (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

module.exports = router;

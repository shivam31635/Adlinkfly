const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');

router.get('/profile', requireAuth, (req, res) => {
  res.render('settings/profile', { title: 'Profile Settings' });
});

router.post('/profile', requireAuth, async (req, res) => {
  try {
    const { username, email, withdrawalMethod, withdrawalAccount } = req.body;

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    const existingUsername = await User.findOne({ username });

    if ((existingEmail && existingEmail._id !== req.user._id) ||
        (existingUsername && existingUsername._id !== req.user._id)) {
      req.flash('error', 'Email or username already taken');
      return res.redirect('/settings/profile');
    }

    await User.findByIdAndUpdate(req.user._id, { username, email, withdrawalMethod, withdrawalAccount });
    req.flash('success', 'Profile updated successfully!');
    res.redirect('/settings/profile');
  } catch (err) {
    req.flash('error', 'Failed to update profile');
    res.redirect('/settings/profile');
  }
});

router.get('/password', requireAuth, (req, res) => {
  res.render('settings/password', { title: 'Change Password' });
});

router.post('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!(await User.comparePassword(req.user, currentPassword))) {
      req.flash('error', 'Current password is incorrect');
      return res.redirect('/settings/password');
    }
    if (newPassword !== confirmPassword) {
      req.flash('error', 'New passwords do not match');
      return res.redirect('/settings/password');
    }
    if (newPassword.length < 6) {
      req.flash('error', 'Password must be at least 6 characters');
      return res.redirect('/settings/password');
    }

    req.user.password = newPassword;
    await User.save(req.user);
    req.flash('success', 'Password changed successfully!');
    res.redirect('/settings/password');
  } catch (err) {
    req.flash('error', 'Failed to change password');
    res.redirect('/settings/password');
  }
});

module.exports = router;

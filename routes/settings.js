const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');

// Profile settings
router.get('/profile', requireAuth, (req, res) => {
  res.render('settings/profile', { title: 'Profile Settings' });
});

router.post('/profile', requireAuth, async (req, res) => {
  try {
    const { username, email, withdrawalMethod, withdrawalAccount } = req.body;

    const existing = await User.findOne({
      $or: [{ email }, { username }],
      _id: { $ne: req.user._id }
    });

    if (existing) {
      req.flash('error', 'Email or username already taken');
      return res.redirect('/settings/profile');
    }

    await User.findByIdAndUpdate(req.user._id, {
      username, email, withdrawalMethod, withdrawalAccount
    });

    req.flash('success', 'Profile updated successfully!');
    res.redirect('/settings/profile');
  } catch (err) {
    req.flash('error', 'Failed to update profile');
    res.redirect('/settings/profile');
  }
});

// Password settings
router.get('/password', requireAuth, (req, res) => {
  res.render('settings/password', { title: 'Change Password' });
});

router.post('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!await req.user.comparePassword(currentPassword)) {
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
    await req.user.save();

    req.flash('success', 'Password changed successfully!');
    res.redirect('/settings/password');
  } catch (err) {
    req.flash('error', 'Failed to change password');
    res.redirect('/settings/password');
  }
});

module.exports = router;

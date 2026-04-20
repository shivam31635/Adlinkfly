const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');

router.get('/', requireAuth, async (req, res) => {
  try {
    const allRefs = await User.findAll({ referredBy: req.user._id });
    const referrals = Array.isArray(allRefs) ? allRefs : (allRefs._users || []);
    const referralLink = `${process.env.SITE_URL || 'http://localhost:3000'}/register?ref=${req.user.referralCode}`;

    res.render('referrals', {
      title: 'Referrals',
      referrals,
      referralLink,
      referralEarnings: (req.user.referralEarnings || 0).toFixed(4),
      referralRate: process.env.REFERRAL_RATE || 20
    });
  } catch (err) {
    req.flash('error', 'Failed to load referrals');
    res.redirect('/dashboard');
  }
});

module.exports = router;

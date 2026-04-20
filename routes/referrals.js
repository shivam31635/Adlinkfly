const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');

router.get('/', requireAuth, async (req, res) => {
  try {
    const referrals = await User.find({ referredBy: req.user._id })
      .select('username email createdAt totalEarnings')
      .sort({ createdAt: -1 });

    const referralLink = `${process.env.SITE_URL || 'http://localhost:3000'}/register?ref=${req.user.referralCode}`;

    res.render('referrals', {
      title: 'Referrals',
      referrals,
      referralLink,
      referralEarnings: req.user.referralEarnings.toFixed(4),
      referralRate: process.env.REFERRAL_RATE || 20
    });
  } catch (err) {
    req.flash('error', 'Failed to load referrals');
    res.redirect('/dashboard');
  }
});

module.exports = router;

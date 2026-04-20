const express = require('express');
const router = express.Router();
const Link = require('../models/Link');
const Click = require('../models/Click');
const User = require('../models/User');

const RESERVED = ['login', 'register', 'logout', 'dashboard', 'links', 'tools',
  'withdraw', 'referrals', 'statistics', 'settings', 'api', 'admin',
  'favicon.ico', 'public', 'track'];

async function recordClick(link, req) {
  try {
    const cpmRate = parseFloat(process.env.CPM_RATE) || 0.40;
    const clickEarnings = cpmRate / 1000;

    await Click.create({
      link: link._id,
      user: link.user,
      ip: req.ip || req.connection?.remoteAddress || '',
      country: 'Unknown',
      earnings: clickEarnings
    });

    link.totalViews = (link.totalViews || 0) + 1;
    link.earnings = (link.earnings || 0) + clickEarnings;
    await Link.save(link);

    const linkOwner = await User.findById(link.user);
    if (linkOwner) {
      linkOwner.totalEarnings = (linkOwner.totalEarnings || 0) + clickEarnings;
      linkOwner.balance = (linkOwner.balance || 0) + clickEarnings;

      if (linkOwner.referredBy) {
        const referralRate = parseFloat(process.env.REFERRAL_RATE) || 20;
        const refEarnings = clickEarnings * (referralRate / 100);
        await User.findByIdAndUpdate(linkOwner.referredBy, {
          $inc: { referralEarnings: refEarnings, balance: refEarnings, totalEarnings: refEarnings }
        });
      }
      await User.save(linkOwner);
    }
  } catch (err) {
    console.error('Click tracking error:', err);
  }
}

router.get('/:code', async (req, res, next) => {
  const { code } = req.params;
  if (RESERVED.includes(code)) return next();

  try {
    const link = await Link.findOne({ shortCode: code, isActive: true });
    if (!link) {
      return res.status(404).render('404', { layout: 'layouts/auth', title: 'Link Not Found' });
    }

    if (req.query.type === '0') {
      await recordClick(link, req);
      return res.redirect(link.originalUrl);
    }

    res.render('redirect', {
      layout: 'layouts/auth',
      title: 'Please Wait...',
      link,
      shortCode: code,
      countdown: 5
    });
  } catch (err) {
    console.error(err);
    next();
  }
});

router.post('/track/:code', async (req, res) => {
  try {
    const link = await Link.findOne({ shortCode: req.params.code, isActive: true });
    if (!link) return res.json({ error: 'Not found' });
    await recordClick(link, req);
    return res.json({ url: link.originalUrl });
  } catch (err) {
    res.json({ error: 'Server error' });
  }
});

module.exports = router;

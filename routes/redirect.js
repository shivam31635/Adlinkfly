const express = require('express');
const router = express.Router();
const Link = require('../models/Link');
const Click = require('../models/Click');
const User = require('../models/User');

// Track click and add earnings
async function recordClick(link, req) {
  try {
    const cpmRate = parseFloat(process.env.CPM_RATE) || 0.40;
    const clickEarnings = cpmRate / 1000;

    await Click.create({
      link: link._id,
      user: link.user,
      ip: req.ip || req.connection.remoteAddress,
      country: 'Unknown',
      earnings: clickEarnings
    });

    link.totalViews += 1;
    link.earnings += clickEarnings;
    await link.save();

    // Update user earnings
    const linkOwner = await User.findById(link.user);
    if (linkOwner) {
      linkOwner.totalEarnings += clickEarnings;
      linkOwner.balance += clickEarnings;

      // Referral earnings
      if (linkOwner.referredBy) {
        const referralRate = parseFloat(process.env.REFERRAL_RATE) || 20;
        const refEarnings = clickEarnings * (referralRate / 100);
        await User.findByIdAndUpdate(linkOwner.referredBy, {
          $inc: { referralEarnings: refEarnings, balance: refEarnings, totalEarnings: refEarnings }
        });
        linkOwner.referralEarnings = (linkOwner.referralEarnings || 0);
      }
      await linkOwner.save();
    }
  } catch (err) {
    console.error('Click tracking error:', err);
  }
}

// Interstitial page
router.get('/:code', async (req, res, next) => {
  const { code } = req.params;

  // Skip reserved routes
  if (['login', 'register', 'logout', 'dashboard', 'links', 'tools', 'withdraw',
       'referrals', 'statistics', 'settings', 'api', 'favicon.ico', 'public'].includes(code)) {
    return next();
  }

  try {
    const link = await Link.findOne({ shortCode: code, isActive: true });
    if (!link) {
      return res.status(404).render('404', { layout: 'layouts/auth', title: 'Link Not Found' });
    }

    const noAds = req.query.type === '0';

    if (noAds) {
      await recordClick(link, req);
      return res.redirect(link.originalUrl);
    }

    // Show interstitial page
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

// AJAX endpoint to record click and get destination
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

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Link = require('../models/Link');
const { generateShortCode, isValidUrl } = require('../middleware/helpers');

// Quick Link page
router.get('/quicklink', requireAuth, (req, res) => {
  res.render('tools/quicklink', {
    title: 'Quick Link',
    apiToken: req.user.apiToken,
    siteUrl: process.env.SITE_URL || 'http://localhost:3000'
  });
});

// Mass Shrinker
router.get('/mass', requireAuth, (req, res) => {
  res.render('tools/mass', { title: 'Mass Shrinker', results: null });
});

router.post('/mass', requireAuth, async (req, res) => {
  try {
    const { urls } = req.body;
    const urlList = urls.split('\n').map(u => u.trim()).filter(u => u.length > 0);
    const results = [];

    for (const url of urlList.slice(0, 50)) {
      if (!isValidUrl(url)) {
        results.push({ original: url, short: null, error: 'Invalid URL' });
        continue;
      }
      let shortCode = generateShortCode(6);
      let attempts = 0;
      while (await Link.findOne({ shortCode }) && attempts < 10) {
        shortCode = generateShortCode(6);
        attempts++;
      }
      const link = await Link.create({
        user: req.user._id,
        originalUrl: url,
        shortCode,
        title: url.substring(0, 60)
      });
      const siteUrl = process.env.SITE_URL || 'http://localhost:3000';
      results.push({ original: url, short: `${siteUrl}/${shortCode}`, error: null });
    }

    res.render('tools/mass', { title: 'Mass Shrinker', results });
  } catch (err) {
    req.flash('error', 'Failed to process URLs');
    res.redirect('/tools/mass');
  }
});

// Full Page Script
router.get('/fullpage', requireAuth, (req, res) => {
  res.render('tools/fullpage', {
    title: 'Full Page Script',
    apiToken: req.user.apiToken,
    siteUrl: process.env.SITE_URL || 'http://localhost:3000'
  });
});

// Developers API page
router.get('/api', requireAuth, (req, res) => {
  res.render('tools/devapi', {
    title: 'Developers API',
    apiToken: req.user.apiToken,
    siteUrl: process.env.SITE_URL || 'http://localhost:3000'
  });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Link = require('../models/Link');
const { generateShortCode, isValidUrl } = require('../middleware/helpers');

// GET /api/v2?api=TOKEN&url=DESTINATION&alias=CUSTOM&type=0|1
router.get('/', async (req, res) => {
  const { api, url, alias, type } = req.query;

  if (!api) {
    return res.json({ status: 'error', message: 'API token is required' });
  }
  if (!url) {
    return res.json({ status: 'error', message: 'URL parameter is required' });
  }
  if (!isValidUrl(url)) {
    return res.json({ status: 'error', message: 'Invalid URL' });
  }

  try {
    const user = await User.findOne({ apiToken: api, isActive: true });
    if (!user) {
      return res.json({ status: 'error', message: 'Invalid API token' });
    }

    let shortCode = alias ? alias.trim() : generateShortCode(6);

    if (alias) {
      const existing = await Link.findOne({ shortCode });
      if (existing) {
        return res.json({ status: 'error', message: 'Alias already in use' });
      }
    } else {
      let attempts = 0;
      while (await Link.findOne({ shortCode }) && attempts < 10) {
        shortCode = generateShortCode(6);
        attempts++;
      }
    }

    const link = await Link.create({
      user: user._id,
      originalUrl: url,
      shortCode,
      title: url.substring(0, 60)
    });

    const siteUrl = process.env.SITE_URL || 'http://localhost:3000';
    const shortUrl = `${siteUrl}/${shortCode}`;

    // type=0 means no ads (direct redirect)
    return res.json({
      status: 'success',
      shortenedUrl: shortUrl,
      shortCode,
      originalUrl: url,
      type: type === '0' ? 'no-ads' : 'interstitial'
    });
  } catch (err) {
    console.error(err);
    return res.json({ status: 'error', message: 'Server error' });
  }
});

module.exports = router;

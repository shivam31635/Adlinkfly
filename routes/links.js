const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Link = require('../models/Link');
const Click = require('../models/Click');
const { generateShortCode, isValidUrl } = require('../middleware/helpers');

router.get('/', requireAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';

    const filter = {};
    if (search) filter.originalUrl = { $regex: search };

    const total = await Link.countByUser(req.user._id, filter);
    const links = await Link.findAllByUser(req.user._id, filter, skip, limit);

    res.render('links/manage', {
      title: 'Manage Links',
      links,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      search,
      siteUrl: process.env.SITE_URL || 'http://localhost:3000'
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to load links');
    res.redirect('/dashboard');
  }
});

router.get('/create', requireAuth, (req, res) => {
  res.render('links/create', { title: 'Create New Link' });
});

router.post('/create', requireAuth, async (req, res) => {
  try {
    const { originalUrl, title, customCode } = req.body;

    if (!originalUrl) {
      req.flash('error', 'URL is required');
      return res.redirect('/links/create');
    }
    if (!isValidUrl(originalUrl)) {
      req.flash('error', 'Please enter a valid URL');
      return res.redirect('/links/create');
    }

    let shortCode = customCode ? customCode.trim() : generateShortCode(6);

    if (customCode) {
      const existing = await Link.findOne({ shortCode });
      if (existing) {
        req.flash('error', 'Custom alias already in use');
        return res.redirect('/links/create');
      }
    } else {
      let attempts = 0;
      while (await Link.findOne({ shortCode }) && attempts < 10) {
        shortCode = generateShortCode(6);
        attempts++;
      }
    }

    await Link.create({
      user: req.user._id,
      originalUrl,
      shortCode,
      title: title || originalUrl.substring(0, 60)
    });

    req.flash('success', `Link created: ${process.env.SITE_URL || 'http://localhost:3000'}/${shortCode}`);
    res.redirect('/links');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to create link');
    res.redirect('/links/create');
  }
});

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const link = await Link.findById(req.params.id);
    if (!link || link.user !== req.user._id) {
      req.flash('error', 'Link not found');
      return res.redirect('/links');
    }
    await Click.deleteByLink(link._id);
    await Link.deleteById(link._id);
    req.flash('success', 'Link deleted successfully');
    res.redirect('/links');
  } catch (err) {
    req.flash('error', 'Failed to delete link');
    res.redirect('/links');
  }
});

router.get('/:id/stats', requireAuth, async (req, res) => {
  try {
    const link = await Link.findById(req.params.id);
    if (!link || link.user !== req.user._id) {
      req.flash('error', 'Link not found');
      return res.redirect('/links');
    }

    const clicks = await Click.findByLink(link._id, 100);

    res.render('links/stats', {
      title: 'Link Statistics',
      link,
      clicks,
      siteUrl: process.env.SITE_URL || 'http://localhost:3000'
    });
  } catch (err) {
    req.flash('error', 'Failed to load stats');
    res.redirect('/links');
  }
});

module.exports = router;

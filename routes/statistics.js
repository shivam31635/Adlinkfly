const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Click = require('../models/Click');
const moment = require('moment');

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    const selectedMonth = req.query.month || moment().format('YYYY-MM');

    const dailyStats = await Click.getDailyStatsByUser(userId, selectedMonth);

    res.render('statistics', {
      title: 'Statistics',
      dailyStats,
      selectedMonth,
      moment
    });
  } catch (err) {
    req.flash('error', 'Failed to load statistics');
    res.redirect('/dashboard');
  }
});

module.exports = router;

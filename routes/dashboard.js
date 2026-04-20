const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Link = require('../models/Link');
const Click = require('../models/Click');
const moment = require('moment');

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    // All user links
    const links = await Link.findAllByUser(userId, {}, 0, 10000);
    const totalViews = links.reduce((sum, l) => sum + (l.totalViews || 0), 0);
    const totalEarnings = links.reduce((sum, l) => sum + (l.earnings || 0), 0);
    const referralEarnings = req.user.referralEarnings || 0;
    const avgCPM = process.env.CPM_RATE || 0.40;

    // Current month stats from pre-aggregated index
    const currentMonth = moment().format('YYYY-MM');
    const dailyStats = await Click.getDailyStatsByUser(userId, currentMonth);

    // Build chart arrays for current month
    const daysInMonth = moment().daysInMonth();
    const chartLabels = [];
    const chartViews = [];
    const chartEarnings = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = moment().date(d).format('YYYY-MM-DD');
      // dailyStats._id is in DD-MM-YYYY
      const parts = dateStr.split('-');
      const ddmmyyyy = `${parts[2]}-${parts[1]}-${parts[0]}`;
      const found = dailyStats.find(s => s._id === ddmmyyyy);
      chartLabels.push(dateStr);
      chartViews.push(found ? found.views : 0);
      chartEarnings.push(found ? parseFloat((found.earnings || 0).toFixed(4)) : 0);
    }

    // Top 10 links
    const topLinks = await Link.findAllByUser(userId, {}, 0, 10000);
    topLinks.sort((a, b) => (b.totalViews || 0) - (a.totalViews || 0));
    const top10 = topLinks.slice(0, 10);

    // Stat rows (last 30 days)
    const statRows = dailyStats.slice(0, 30);

    res.render('dashboard', {
      title: 'Dashboard',
      totalViews,
      totalEarnings: totalEarnings.toFixed(4),
      referralEarnings: referralEarnings.toFixed(4),
      avgCPM: parseFloat(avgCPM).toFixed(2),
      chartLabels: JSON.stringify(chartLabels),
      chartViews: JSON.stringify(chartViews),
      chartEarnings: JSON.stringify(chartEarnings),
      statRows,
      topLinks: top10,
      currentMonth: moment().format('MMMM YYYY'),
      moment
    });
  } catch (err) {
    console.error(err);
    res.render('dashboard', {
      title: 'Dashboard',
      totalViews: 0, totalEarnings: '0.0000',
      referralEarnings: '0.0000', avgCPM: '0.40',
      chartLabels: '[]', chartViews: '[]', chartEarnings: '[]',
      statRows: [], topLinks: [], currentMonth: '', moment
    });
  }
});

module.exports = router;

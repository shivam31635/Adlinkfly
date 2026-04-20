const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Link = require('../models/Link');
const Click = require('../models/Click');
const moment = require('moment');

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    // Summary stats
    const links = await Link.find({ user: userId });
    const totalViews = links.reduce((sum, l) => sum + l.totalViews, 0);
    const totalEarnings = links.reduce((sum, l) => sum + l.earnings, 0);
    const referralEarnings = req.user.referralEarnings || 0;
    const avgCPM = process.env.CPM_RATE || 0.40;

    // Monthly chart data (current month)
    const now = moment();
    const startOfMonth = now.clone().startOf('month').toDate();
    const endOfMonth = now.clone().endOf('month').toDate();

    const dailyClicks = await Click.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfMonth, $lte: endOfMonth }
        }
      },
      {
        $lookup: {
          from: 'links',
          localField: 'link',
          foreignField: '_id',
          as: 'linkData'
        }
      },
      { $unwind: '$linkData' },
      { $match: { 'linkData.user': userId } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          views: { $sum: 1 },
          earnings: { $sum: '$earnings' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Build chart arrays
    const daysInMonth = now.daysInMonth();
    const chartLabels = [];
    const chartViews = [];
    const chartEarnings = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = now.clone().date(d).format('YYYY-MM-DD');
      const found = dailyClicks.find(c => c._id === dateStr);
      chartLabels.push(dateStr);
      chartViews.push(found ? found.views : 0);
      chartEarnings.push(found ? parseFloat(found.earnings.toFixed(4)) : 0);
    }

    // Daily stats table
    const statRows = await Click.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfMonth, $lte: endOfMonth }
        }
      },
      {
        $lookup: {
          from: 'links',
          localField: 'link',
          foreignField: '_id',
          as: 'linkData'
        }
      },
      { $unwind: '$linkData' },
      { $match: { 'linkData.user': userId } },
      {
        $group: {
          _id: { $dateToString: { format: '%d-%m-%Y', date: '$createdAt' } },
          views: { $sum: 1 },
          earnings: { $sum: '$earnings' }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 30 }
    ]);

    // Top 10 links
    const topLinks = await Link.find({ user: userId })
      .sort({ totalViews: -1 })
      .limit(10);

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
      topLinks,
      currentMonth: now.format('MMMM YYYY'),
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

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Click = require('../models/Click');
const moment = require('moment');

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    const selectedMonth = req.query.month || moment().format('YYYY-MM');
    const startDate = moment(selectedMonth, 'YYYY-MM').startOf('month').toDate();
    const endDate = moment(selectedMonth, 'YYYY-MM').endOf('month').toDate();

    const dailyStats = await Click.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      {
        $lookup: {
          from: 'links', localField: 'link',
          foreignField: '_id', as: 'linkData'
        }
      },
      { $unwind: '$linkData' },
      { $match: { 'linkData.user': userId } },
      {
        $group: {
          _id: { $dateToString: { format: '%d-%m-%Y', date: '$createdAt' } },
          views: { $sum: 1 },
          earnings: { $sum: '$earnings' },
          referralEarnings: { $sum: 0 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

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

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Link = require('../models/Link');
const Click = require('../models/Click');
const Withdrawal = require('../models/Withdrawal');
const Settings = require('../models/Settings');

// Admin middleware
const requireAdmin = async (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).send('Access denied');
  }
  next();
};

// Admin Dashboard
router.get('/', requireAdmin, async (req, res) => {
  try {
    const totalUsers    = await User.countDocuments();
    const totalLinks    = await Link.countDocuments();
    const totalClicks   = await Click.countDocuments();
    const totalEarnings = await Click.aggregate([{ $group: { _id: null, total: { $sum: '$earnings' } } }]);
    const pendingWithdrawals = await Withdrawal.countDocuments({ status: 'pending' });
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);

    res.render('admin/dashboard', {
      layout: 'layouts/admin',
      title: 'Admin Dashboard',
      totalUsers, totalLinks, totalClicks,
      totalEarnings: totalEarnings[0] ? totalEarnings[0].total.toFixed(4) : '0.0000',
      pendingWithdrawals,
      recentUsers
    });
  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
});

// Users list
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const search = req.query.search || '';
    const query = search ? {
      $or: [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ]
    } : {};

    const total = await User.countDocuments(query);
    const users = await User.find(query).sort({ createdAt: -1 }).skip((page-1)*limit).limit(limit);

    res.render('admin/users', {
      layout: 'layouts/admin',
      title: 'Manage Users',
      users, search,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    req.flash('error', 'Failed to load users');
    res.redirect('/admin');
  }
});

// Toggle user status
router.post('/users/:id/toggle', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) { req.flash('error', 'User not found'); return res.redirect('/admin/users'); }
    user.isActive = !user.isActive;
    await user.save();
    req.flash('success', `User ${user.isActive ? 'activated' : 'suspended'}`);
    res.redirect('/admin/users');
  } catch (err) {
    req.flash('error', 'Failed');
    res.redirect('/admin/users');
  }
});

// Delete user
router.post('/users/:id/delete', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) { req.flash('error', 'User not found'); return res.redirect('/admin/users'); }
    const links = await Link.find({ user: user._id });
    for (const link of links) {
      await Click.deleteMany({ link: link._id });
    }
    await Link.deleteMany({ user: user._id });
    await Withdrawal.deleteMany({ user: user._id });
    await user.deleteOne();
    req.flash('success', 'User deleted');
    res.redirect('/admin/users');
  } catch (err) {
    req.flash('error', 'Failed');
    res.redirect('/admin/users');
  }
});

// Withdrawals
router.get('/withdrawals', requireAdmin, async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const withdrawals = await Withdrawal.find({ status })
      .populate('user', 'username email')
      .sort({ createdAt: -1 });

    res.render('admin/withdrawals', {
      layout: 'layouts/admin',
      title: 'Withdrawal Requests',
      withdrawals, status
    });
  } catch (err) {
    req.flash('error', 'Failed to load');
    res.redirect('/admin');
  }
});

// Approve/Reject withdrawal
router.post('/withdrawals/:id/:action', requireAdmin, async (req, res) => {
  try {
    const { action } = req.params;
    const w = await Withdrawal.findById(req.params.id);
    if (!w) { req.flash('error', 'Not found'); return res.redirect('/admin/withdrawals'); }

    if (action === 'approve') {
      w.status = 'approved';
      req.flash('success', 'Withdrawal approved');
    } else if (action === 'reject') {
      w.status = 'rejected';
      // Refund balance
      await User.findByIdAndUpdate(w.user, { $inc: { balance: w.amount } });
      req.flash('success', 'Withdrawal rejected and balance refunded');
    }
    await w.save();
    res.redirect('/admin/withdrawals');
  } catch (err) {
    req.flash('error', 'Failed');
    res.redirect('/admin/withdrawals');
  }
});

// All links
router.get('/links', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const links = await Link.find()
      .populate('user', 'username')
      .sort({ createdAt: -1 })
      .skip((page-1)*limit)
      .limit(limit);
    const total = await Link.countDocuments();

    res.render('admin/links', {
      layout: 'layouts/admin',
      title: 'All Links',
      links, currentPage: page,
      totalPages: Math.ceil(total / limit),
      siteUrl: process.env.SITE_URL || 'http://localhost:3000'
    });
  } catch (err) {
    req.flash('error', 'Failed');
    res.redirect('/admin');
  }
});

// Settings
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.render('admin/settings', {
      layout: 'layouts/admin',
      title: 'Site Settings',
      settings
    });
  } catch (err) {
    req.flash('error', 'Failed to load settings');
    res.redirect('/admin');
  }
});

router.post('/settings', requireAdmin, async (req, res) => {
  try {
    const { siteName, siteUrl, cpmRate, minWithdrawal, referralRate, announcement, adScript } = req.body;
    await Settings.findOneAndUpdate({}, {
      siteName, siteUrl,
      cpmRate: parseFloat(cpmRate),
      minWithdrawal: parseFloat(minWithdrawal),
      referralRate: parseFloat(referralRate),
      announcement, adScript
    }, { upsert: true });

    req.flash('success', 'Settings saved!');
    res.redirect('/admin/settings');
  } catch (err) {
    req.flash('error', 'Failed to save');
    res.redirect('/admin/settings');
  }
});

module.exports = router;

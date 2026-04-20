const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Link = require('../models/Link');
const Click = require('../models/Click');
const Withdrawal = require('../models/Withdrawal');
const Settings = require('../models/Settings');

const requireAdmin = async (req, res, next) => {
  if (!req.session.userId) return res.redirect('/login');
  if (!req.user || !req.user.isAdmin) return res.status(403).send('Access denied');
  next();
};

// Dashboard
router.get('/', requireAdmin, async (req, res) => {
  try {
    const totalUsers    = await User.countDocuments();
    const totalLinks    = await Link.countDocuments();
    const totalClicks   = await Click.countDocuments();
    const totalEarnings = await Click.getTotalEarnings();
    const pendingWithdrawals = await Withdrawal.countByStatus('pending');
    const recentUsersRaw = await User.findAll({}, 'createdAt', -1, 0, 5);
    const recentUsers = Array.isArray(recentUsersRaw) ? recentUsersRaw : (recentUsersRaw._users || []);

    res.render('admin/dashboard', {
      layout: 'layouts/admin',
      title: 'Admin Dashboard',
      totalUsers, totalLinks, totalClicks,
      totalEarnings: totalEarnings.toFixed(4),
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
    const filter = search ? {
      $or: [
        { username: { $regex: search } },
        { email: { $regex: search } }
      ]
    } : {};

    const total = await User.countDocuments(filter);
    const usersRaw = await User.findAll(filter, 'createdAt', -1, (page - 1) * limit, limit);
    const users = Array.isArray(usersRaw) ? usersRaw : (usersRaw._users || []);

    res.render('admin/users', {
      layout: 'layouts/admin',
      title: 'Manage Users',
      users,
      search,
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
    await User.save(user);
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
    await Link.deleteByUser(user._id);
    await Withdrawal.deleteByUser(user._id);
    await User.deleteById(user._id);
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
    const withdrawals = await Withdrawal.findByStatus(status);

    res.render('admin/withdrawals', {
      layout: 'layouts/admin',
      title: 'Withdrawal Requests',
      withdrawals,
      status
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
      await Withdrawal.updateStatus(w._id, 'approved');
      req.flash('success', 'Withdrawal approved');
    } else if (action === 'reject') {
      await Withdrawal.updateStatus(w._id, 'rejected');
      await User.findByIdAndUpdate(w.user, { $inc: { balance: w.amount } });
      req.flash('success', 'Withdrawal rejected and balance refunded');
    }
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
    const links = await Link.findAll((page - 1) * limit, limit);
    const total = await Link.countDocuments();

    // Populate user info
    for (const link of links) {
      const user = await User.findById(link.user);
      link.userInfo = user ? { username: user.username } : null;
    }

    res.render('admin/links', {
      layout: 'layouts/admin',
      title: 'All Links',
      links,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      siteUrl: process.env.SITE_URL || 'http://localhost:3000'
    });
  } catch (err) {
    req.flash('error', 'Failed');
    res.redirect('/admin');
  }
});

// Settings GET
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

// Settings POST
router.post('/settings', requireAdmin, async (req, res) => {
  try {
    const { siteName, siteUrl, cpmRate, minWithdrawal, referralRate, announcement, adScript } = req.body;
    await Settings.update({
      siteName, siteUrl,
      cpmRate: parseFloat(cpmRate),
      minWithdrawal: parseFloat(minWithdrawal),
      referralRate: parseFloat(referralRate),
      announcement, adScript
    });
    req.flash('success', 'Settings saved!');
    res.redirect('/admin/settings');
  } catch (err) {
    req.flash('error', 'Failed to save');
    res.redirect('/admin/settings');
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const Withdrawal = require('../models/Withdrawal');
const User = require('../models/User');

router.get('/', requireAuth, async (req, res) => {
  try {
    const withdrawals = await Withdrawal.find({ user: req.user._id }).sort({ createdAt: -1 });
    const minWithdrawal = parseFloat(process.env.MIN_WITHDRAWAL) || 5;
    res.render('withdraw', {
      title: 'Withdraw',
      withdrawals,
      minWithdrawal,
      balance: req.user.balance.toFixed(4)
    });
  } catch (err) {
    req.flash('error', 'Failed to load');
    res.redirect('/dashboard');
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { amount, method, accountDetails } = req.body;
    const minWithdrawal = parseFloat(process.env.MIN_WITHDRAWAL) || 5;
    const amt = parseFloat(amount);

    if (!amt || amt < minWithdrawal) {
      req.flash('error', `Minimum withdrawal is $${minWithdrawal}`);
      return res.redirect('/withdraw');
    }
    if (req.user.balance < amt) {
      req.flash('error', 'Insufficient balance');
      return res.redirect('/withdraw');
    }
    if (!method || !accountDetails) {
      req.flash('error', 'All fields are required');
      return res.redirect('/withdraw');
    }

    await Withdrawal.create({ user: req.user._id, amount: amt, method, accountDetails });
    await User.findByIdAndUpdate(req.user._id, { $inc: { balance: -amt } });

    req.flash('success', 'Withdrawal request submitted!');
    res.redirect('/withdraw');
  } catch (err) {
    req.flash('error', 'Failed to submit request');
    res.redirect('/withdraw');
  }
});

module.exports = router;

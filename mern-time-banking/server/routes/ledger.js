const express = require('express');
const LedgerEntry = require('../models/LedgerEntry');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// My own credit history, newest first, with the running balance series
// the dashboard chart draws from.
router.get('/me', auth, async (req, res) => {
  const entries = await LedgerEntry.find({ user: req.user.id })
    .populate('exchange', 'hours status')
    .sort({ createdAt: -1 })
    .limit(100);
  const user = await User.findById(req.user.id);
  const series = [...entries].reverse().map((e) => ({
    at: e.createdAt, balance: e.balanceAfter, type: e.type, hours: e.hours
  }));
  res.json({
    entries,
    balance: user ? user.credits : 0,
    reserved: user ? user.creditsReserved : 0,
    series
  });
});

module.exports = router;

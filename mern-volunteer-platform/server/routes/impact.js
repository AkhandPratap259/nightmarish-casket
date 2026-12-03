const express = require('express');
const HoursEntry = require('../models/HoursEntry');
const Opportunity = require('../models/Opportunity');
const Shift = require('../models/Shift');
const Signup = require('../models/Signup');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { CAUSES } = require('../lib/causes');

const router = express.Router();

const BADGES = [
  { key: 'first-shift', label: 'First Shift', detail: 'Completed your first shift', test: (s) => s.shiftsAttended >= 1 },
  { key: 'ten-hours', label: '10 Hours', detail: '10 verified hours of volunteering', test: (s) => s.hoursVerified >= 10 },
  { key: 'twenty-five-hours', label: '25 Hours', detail: '25 verified hours of volunteering', test: (s) => s.hoursVerified >= 25 },
  { key: 'fifty-hours', label: '50 Hours', detail: '50 verified hours of volunteering', test: (s) => s.hoursVerified >= 50 },
  { key: 'five-causes', label: 'Five Causes', detail: 'Volunteered across 5 different causes', test: (s) => s.causesWorked >= 5 },
  { key: 'perfect-record', label: 'Reliable', detail: '5+ shifts attended with no no-shows', test: (s) => s.shiftsAttended >= 5 && s.shiftsNoShow === 0 }
];

// Community totals — public, drives the landing-page tree and stats.
router.get('/community', async (req, res) => {
  const [volunteers, hoursAgg, shiftsDone, opps] = await Promise.all([
    User.countDocuments({ role: 'volunteer' }),
    HoursEntry.aggregate([{ $group: { _id: null, total: { $sum: '$hours' } } }]),
    Shift.countDocuments({ status: 'completed' }),
    Opportunity.countDocuments()
  ]);
  const byCause = await HoursEntry.aggregate([
    { $lookup: { from: 'opportunities', localField: 'opportunity', foreignField: '_id', as: 'opp' } },
    { $unwind: '$opp' },
    { $group: { _id: '$opp.cause', hours: { $sum: '$hours' }, shifts: { $sum: 1 } } }
  ]);
  const hoursByCause = CAUSES.map((c) => {
    const row = byCause.find((r) => r._id === c.key);
    return { cause: c.key, colour: c.colour, hours: row?.hours || 0, entries: row?.shifts || 0 };
  });
  res.json({
    volunteers,
    hoursTotal: hoursAgg[0]?.total || 0,
    shiftsCompleted: shiftsDone,
    opportunities: opps,
    hoursByCause
  });
});

// My verified impact: hours by cause, monthly trend, badges, ledger.
router.get('/me', auth, async (req, res) => {
  const me = await User.findById(req.user.id);
  const entries = await HoursEntry.find({ volunteer: req.user.id })
    .populate('opportunity', 'title cause')
    .populate('shift', 'startsAt endsAt')
    .sort({ createdAt: -1 });
  const byCause = await HoursEntry.aggregate([
    { $match: { volunteer: me._id } },
    { $lookup: { from: 'opportunities', localField: 'opportunity', foreignField: '_id', as: 'opp' } },
    { $unwind: '$opp' },
    { $group: { _id: '$opp.cause', hours: { $sum: '$hours' } } }
  ]);
  const hoursByCause = CAUSES.map((c) => {
    const row = byCause.find((r) => r._id === c.key);
    return { cause: c.key, colour: c.colour, hours: row?.hours || 0 };
  });
  // Monthly trend over the last 6 months.
  const trend = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const hours = entries
      .filter((e) => e.createdAt >= start && e.createdAt < end)
      .reduce((n, e) => n + e.hours, 0);
    trend.push({ month: start.toLocaleString('en-GB', { month: 'short' }), hours });
  }
  const causesWorked = new Set(entries.map((e) => e.opportunity?.cause).filter(Boolean)).size;
  const stats = {
    hoursVerified: me.hoursVerified,
    shiftsAttended: me.shiftsAttended,
    shiftsNoShow: me.shiftsNoShow,
    causesWorked
  };
  const badges = BADGES.map((b) => ({ ...b, earned: b.test(stats) }));
  res.json({ stats, hoursByCause, trend, badges, entries });
});

module.exports = router;

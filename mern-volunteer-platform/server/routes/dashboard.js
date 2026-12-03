const express = require('express');
const Opportunity = require('../models/Opportunity');
const Shift = require('../models/Shift');
const Signup = require('../models/Signup');
const HoursEntry = require('../models/HoursEntry');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { withCoverage } = require('../lib/coverage');

const router = express.Router();

router.get('/community', async (req, res) => {
  const [volunteers, organisers, hoursAgg, shiftsDone, upcoming] = await Promise.all([
    User.countDocuments({ role: 'volunteer' }),
    User.countDocuments({ role: 'organiser' }),
    HoursEntry.aggregate([{ $group: { _id: null, total: { $sum: '$hours' } } }]),
    Shift.countDocuments({ status: 'completed' }),
    Shift.countDocuments({ status: 'scheduled', startsAt: { $gt: new Date() } })
  ]);
  const leaders = await User.find({ role: 'volunteer' })
    .sort({ hoursVerified: -1 }).limit(5).select('name hoursVerified shiftsAttended');
  res.json({
    volunteers, organisers,
    hoursTotal: hoursAgg[0]?.total || 0,
    shiftsCompleted: shiftsDone,
    upcomingShifts: upcoming,
    leaders
  });
});

router.get('/me', auth, async (req, res) => {
  const upcoming = await Signup.find({ volunteer: req.user.id, status: 'confirmed' })
    .populate({ path: 'shift', populate: { path: 'opportunity', select: 'title cause location' } })
    .sort({ createdAt: -1 });
  const nextShifts = upcoming
    .filter((s) => s.shift && s.shift.status === 'scheduled' && s.shift.startsAt > new Date())
    .slice(0, 4);
  const waitlisted = await Signup.countDocuments({ volunteer: req.user.id, status: 'waitlisted' });
  res.json({ nextShifts, waitlisted });
});

// Organiser desk: my opportunities, upcoming shifts with coverage, and
// the at-risk shifts that need attention first.
router.get('/organiser', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const myOpps = await Opportunity.find({ organiser: req.user.id }).select('_id title cause');
  const oppIds = myOpps.map((o) => o._id);
  const shifts = await Shift.find({ opportunity: { $in: oppIds }, status: 'scheduled' })
    .populate('opportunity', 'title cause location')
    .sort({ startsAt: 1 });
  const covered = await withCoverage(shifts);
  const atRisk = covered.filter((s) => s.coverage.atRisk);
  const volunteersNeeded = covered.reduce(
    (n, s) => n + Math.max(0, s.capacity - s.coverage.confirmed), 0);
  res.json({
    opportunities: myOpps.length,
    upcomingShifts: covered.length,
    volunteersNeeded,
    atRisk,
    shifts: covered.slice(0, 12)
  });
});

module.exports = router;

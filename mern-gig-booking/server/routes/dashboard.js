const express = require('express');
const Gig = require('../models/Gig');
const User = require('../models/User');
const Venue = require('../models/Venue');
const Application = require('../models/Application');
const Follow = require('../models/Follow');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

function dayBounds(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

// Tonight's board: gigs happening today, plus tomorrow's as "up next".
router.get('/tonight', async (req, res) => {
  const now = new Date();
  const { start, end } = dayBounds(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const t2 = dayBounds(tomorrow);
  const [tonight, upNext] = await Promise.all([
    Gig.find({ date: { $gte: start, $lte: end }, status: { $in: ['open', 'booked'] } })
      .populate('venue', 'name city stage')
      .populate('bookedMusician', 'name actName')
      .sort({ startMin: 1 }).lean(),
    Gig.find({ date: { $gte: t2.start, $lte: t2.end }, status: { $in: ['open', 'booked'] } })
      .populate('venue', 'name city stage')
      .sort({ startMin: 1 }).lean()
  ]);
  res.json({
    date: start.toISOString().slice(0, 10),
    tonight: tonight.map((g) => ({ ...g, id: g._id })),
    upNext: upNext.map((g) => ({ ...g, id: g._id }))
  });
});

// Weekly gig density: counts per day for the next 7 days, from real gigs.
router.get('/density', async (req, res) => {
  const now = new Date();
  const { start } = dayBounds(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const gigs = await Gig.find({
    date: { $gte: start, $lt: end },
    status: { $in: ['open', 'booked'] }
  }).lean();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const count = gigs.filter((g) => {
      const gd = new Date(g.date);
      return gd.toDateString() === d.toDateString();
    }).length;
    days.push({ date: d.toISOString().slice(0, 10), label, count });
  }
  res.json({ days, total: gigs.length });
});

// Feed for a signed-in fan/musician: gigs from followed musicians and venues.
router.get('/followed', auth, async (req, res) => {
  const follows = await Follow.find({ follower: req.user.id });
  const musicianIds = follows.filter((f) => f.targetType === 'musician').map((f) => f.targetId);
  const venueIds = follows.filter((f) => f.targetType === 'venue').map((f) => f.targetId);
  const now = new Date();
  const { start } = dayBounds(now);
  const gigs = await Gig.find({
    date: { $gte: start },
    status: { $in: ['open', 'booked'] },
    $or: [
      { venue: { $in: venueIds } },
      { bookedMusician: { $in: musicianIds } }
    ]
  })
    .populate('venue', 'name city stage')
    .populate('bookedMusician', 'name actName')
    .sort({ date: 1, startMin: 1 }).lean();
  res.json({ gigs: gigs.map((g) => ({ ...g, id: g._id })) });
});

// Admin overview: counts only, no personal data beyond totals.
router.get('/admin', auth, requireRole('admin'), async (req, res) => {
  const [users, venues, gigs, applications] = await Promise.all([
    User.countDocuments(), Venue.countDocuments(), Gig.countDocuments(), Application.countDocuments()
  ]);
  const gigsByStatus = await Gig.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const appsByStatus = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  res.json({
    users, venues, gigs, applications,
    gigsByStatus: Object.fromEntries(gigsByStatus.map((r) => [r._id, r.count])),
    appsByStatus: Object.fromEntries(appsByStatus.map((r) => [r._id, r.count]))
  });
});

module.exports = router;

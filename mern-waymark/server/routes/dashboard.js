const express = require('express');
const Booking = require('../models/Booking');
const Hike = require('../models/Hike');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res) => {
  let bookingQuery = {};
  let hikeQuery = {};
  if (req.user.role === 'member') bookingQuery = { member: req.user.id };
  if (req.user.role === 'host') {
    const mine = await Hike.find({ host: req.user.id }).select('_id').lean();
    bookingQuery = { hike: { $in: mine.map((h) => h._id) } };
    hikeQuery = { host: req.user.id };
  }
  const [bookings, hikes, viewer] = await Promise.all([
    Booking.find(bookingQuery).populate('hike', 'title terrain difficulty').lean(),
    Hike.find(hikeQuery).populate('host', 'name ratingAvg ratingCount').lean(),
    User.findById(req.user.id).lean()
  ]);
  const byStatus = { booked: 0, briefed: 0, 'on-trail': 0, completed: 0, cancelled: 0 };
  const byTerrain = {};
  const byDifficulty = {};
  let spend = 0;
  for (const b of bookings) {
    byStatus[b.status] = (byStatus[b.status] || 0) + 1;
    if (b.hike && b.hike.terrain) byTerrain[b.hike.terrain] = (byTerrain[b.hike.terrain] || 0) + 1;
    if (b.hike && b.hike.difficulty) byDifficulty[b.hike.difficulty] = (byDifficulty[b.hike.difficulty] || 0) + 1;
    if (b.status !== 'cancelled') spend += b.totalInr || 0;
  }
  const open = await Hike.find({ status: 'open' }).populate('host', 'name ratingAvg ratingCount').lean();
  const scored = open.map((h) => ({ id: h._id, title: h.title, terrain: h.terrain, spotsLeft: h.spotsLeft, score: fitScore(h, h.host, viewer).score }));
  const topHikes = [...scored].sort((a, b) => b.score - a.score).slice(0, 5);
  res.json({
    role: req.user.role,
    totals: {
      bookings: bookings.length,
      completed: byStatus.completed,
      onTrail: byStatus.briefed + byStatus['on-trail'],
      hikes: hikes.length,
      openSpots: open.reduce((sum, h) => sum + h.spotsLeft, 0),
      spendInr: spend
    },
    byStatus,
    byTerrain: Object.entries(byTerrain).map(([terrain, count]) => ({ terrain, count })).sort((a, b) => b.count - a.count),
    byDifficulty: Object.entries(byDifficulty).map(([difficulty, count]) => ({ difficulty, count })).sort((a, b) => b.count - a.count),
    topHikes,
    avgScore: scored.length ? Math.round(scored.reduce((sum, h) => sum + h.score, 0) / scored.length) : 0
  });
});
module.exports = router;

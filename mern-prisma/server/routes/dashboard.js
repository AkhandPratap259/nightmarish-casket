const express = require('express');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res) => {
  let bookingQuery = {};
  let sessionQuery = {};
  if (req.user.role === 'member') bookingQuery = { member: req.user.id };
  if (req.user.role === 'host') {
    const mine = await Session.find({ host: req.user.id }).select('_id').lean();
    bookingQuery = { session: { $in: mine.map((s) => s._id) } };
    sessionQuery = { host: req.user.id };
  }
  const [bookings, sessions, viewer] = await Promise.all([
    Booking.find(bookingQuery).populate('session', 'title technique').lean(),
    Session.find(sessionQuery).populate('host', 'name ratingAvg ratingCount').lean(),
    User.findById(req.user.id).lean()
  ]);
  const byStatus = { booked: 0, shaped: 0, annealing: 0, ready: 0, cancelled: 0 };
  const byTechnique = {};
  let spend = 0;
  for (const b of bookings) {
    byStatus[b.status] = (byStatus[b.status] || 0) + 1;
    if (b.session && b.session.technique) byTechnique[b.session.technique] = (byTechnique[b.session.technique] || 0) + 1;
    if (b.status !== 'cancelled') spend += b.totalInr || 0;
  }
  const open = await Session.find({ status: 'open' }).populate('host', 'name ratingAvg ratingCount').lean();
  const scored = open.map((s) => ({ id: s._id, title: s.title, technique: s.technique, stationsLeft: s.stationsLeft, score: fitScore(s, s.host, viewer).score }));
  const topSessions = [...scored].sort((a, b) => b.score - a.score).slice(0, 5);
  res.json({
    role: req.user.role,
    totals: {
      bookings: bookings.length,
      ready: byStatus.ready,
      inAnnealer: byStatus.shaped + byStatus.annealing,
      sessions: sessions.length,
      openStations: open.reduce((sum, s) => sum + s.stationsLeft, 0),
      spendInr: spend
    },
    byStatus,
    byTechnique: Object.entries(byTechnique).map(([technique, count]) => ({ technique, count })).sort((a, b) => b.count - a.count),
    topSessions,
    avgScore: scored.length ? Math.round(scored.reduce((sum, s) => sum + s.score, 0) / scored.length) : 0
  });
});
module.exports = router;

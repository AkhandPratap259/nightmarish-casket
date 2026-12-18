const express = require('express');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res, next) => {
  try {
    let bookingFilter = {};
    let sessionFilter = { status: 'active' };
    if (req.user.role === 'member') bookingFilter = { member: req.user.id };
    else if (req.user.role === 'architect') {
      const mine = await Session.find({ architect: req.user.id }).select('_id');
      bookingFilter = { session: { $in: mine.map((d) => d._id) } };
      sessionFilter = { architect: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('session');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byDiscipline = {};
    const byDifficulty = {};
    const byLocation = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.session) {
        byDiscipline[b.session.discipline] = (byDiscipline[b.session.discipline] || 0) + 1;
        byDifficulty[b.session.difficulty] = (byDifficulty[b.session.difficulty] || 0) + 1;
        byLocation[b.session.location] = (byLocation[b.session.location] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const sessions = await Session.find({ status: 'active' }).populate('architect').lean();
    const topSessions = sessions
      .map((d) => ({
        id: d._id, title: d.title, location: d.location, discipline: d.discipline,
        difficulty: d.difficulty, seatsLeft: d.seatsLeft, priceInr: d.priceInr,
        detailIndex: d.detailIndex,
        score: fitScore(d, d.architect, viewer).score
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const scopedSessions = await Session.countDocuments(sessionFilter);
    res.json({
      analytics: {
        role: req.user.role,
        totalBookings: bookings.length,
        activeBookings: active.length,
        totalSessions: scopedSessions,
        seatsOpen: sessions.reduce((s, d) => s + d.seatsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byDiscipline, byDifficulty, byLocation, topSessions
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

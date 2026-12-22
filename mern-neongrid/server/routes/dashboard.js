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
    if (req.user.role === 'player') bookingFilter = { player: req.user.id };
    else if (req.user.role === 'host') {
      const mine = await Session.find({ host: req.user.id }).select('_id');
      bookingFilter = { session: { $in: mine.map((d) => d._id) } };
      sessionFilter = { host: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('session');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byGenre = {};
    const byDifficulty = {};
    const byLocation = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.session) {
        byGenre[b.session.genre] = (byGenre[b.session.genre] || 0) + 1;
        byDifficulty[b.session.difficulty] = (byDifficulty[b.session.difficulty] || 0) + 1;
        byLocation[b.session.location] = (byLocation[b.session.location] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const sessions = await Session.find({ status: 'active' }).populate('host').lean();
    const topSessions = sessions
      .map((d) => ({
        id: d._id, title: d.title, location: d.location, genre: d.genre,
        difficulty: d.difficulty, stationsLeft: d.stationsLeft, priceInr: d.priceInr,
        cabinetIndex: d.cabinetIndex,
        score: fitScore(d, d.host, viewer).score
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
        stationsOpen: sessions.reduce((s, d) => s + d.stationsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byGenre, byDifficulty, byLocation, topSessions
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

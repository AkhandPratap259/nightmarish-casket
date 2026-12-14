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
    else if (req.user.role === 'host') {
      const mine = await Session.find({ instructor: req.user.id }).select('_id');
      bookingFilter = { session: { $in: mine.map((s) => s._id) } };
      sessionFilter = { instructor: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('session');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byScript = {};
    const byLevel = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.session) {
        byScript[b.session.script] = (byScript[b.session.script] || 0) + 1;
        byLevel[b.session.level] = (byLevel[b.session.level] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const sessions = await Session.find({ status: 'active' }).populate('instructor').lean();
    const topSessions = sessions
      .map((s) => ({ id: s._id, title: s.title, script: s.script, level: s.level, city: s.city, seatsLeft: s.seatsLeft, priceInr: s.priceInr, score: fitScore(s, s.instructor, viewer).score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const scopedSessions = await Session.countDocuments(sessionFilter);
    res.json({
      analytics: {
        role: req.user.role,
        totalBookings: bookings.length,
        activeBookings: active.length,
        totalSessions: scopedSessions,
        seatsOpen: sessions.reduce((s, x) => s + x.seatsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byScript, byLevel, topSessions
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

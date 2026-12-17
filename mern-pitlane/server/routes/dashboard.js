const express = require('express');
const Booking = require('../models/Booking');
const Heat = require('../models/Heat');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res, next) => {
  try {
    let bookingFilter = {};
    let heatFilter = { status: 'active' };
    if (req.user.role === 'member') bookingFilter = { member: req.user.id };
    else if (req.user.role === 'marshal') {
      const mine = await Heat.find({ marshal: req.user.id }).select('_id');
      bookingFilter = { heat: { $in: mine.map((d) => d._id) } };
      heatFilter = { marshal: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('heat');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byKartClass = {};
    const byDifficulty = {};
    const byLocation = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.heat) {
        byKartClass[b.heat.kartClass] = (byKartClass[b.heat.kartClass] || 0) + 1;
        byDifficulty[b.heat.difficulty] = (byDifficulty[b.heat.difficulty] || 0) + 1;
        byLocation[b.heat.location] = (byLocation[b.heat.location] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const heats = await Heat.find({ status: 'active' }).populate('marshal').lean();
    const topHeats = heats
      .map((d) => ({
        id: d._id, title: d.title, location: d.location, kartClass: d.kartClass,
        difficulty: d.difficulty, kartsLeft: d.kartsLeft, priceInr: d.priceInr,
        gripIndex: d.gripIndex,
        score: fitScore(d, d.marshal, viewer).score
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const scopedHeats = await Heat.countDocuments(heatFilter);
    res.json({
      analytics: {
        role: req.user.role,
        totalBookings: bookings.length,
        activeBookings: active.length,
        totalHeats: scopedHeats,
        kartsOpen: heats.reduce((s, d) => s + d.kartsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byKartClass, byDifficulty, byLocation, topHeats
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

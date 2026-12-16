const express = require('express');
const Booking = require('../models/Booking');
const Walk = require('../models/Walk');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res, next) => {
  try {
    let bookingFilter = {};
    let walkFilter = { status: 'active' };
    if (req.user.role === 'member') bookingFilter = { member: req.user.id };
    else if (req.user.role === 'guide') {
      const mine = await Walk.find({ guide: req.user.id }).select('_id');
      bookingFilter = { walk: { $in: mine.map((d) => d._id) } };
      walkFilter = { guide: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('walk');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byHabitat = {};
    const byDifficulty = {};
    const byLocation = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.walk) {
        byHabitat[b.walk.habitat] = (byHabitat[b.walk.habitat] || 0) + 1;
        byDifficulty[b.walk.difficulty] = (byDifficulty[b.walk.difficulty] || 0) + 1;
        byLocation[b.walk.location] = (byLocation[b.walk.location] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const walks = await Walk.find({ status: 'active' }).populate('guide').lean();
    const topWalks = walks
      .map((d) => ({
        id: d._id, title: d.title, location: d.location, habitat: d.habitat,
        difficulty: d.difficulty, spotsLeft: d.spotsLeft, priceInr: d.priceInr,
        tideHeightM: d.tideHeightM,
        score: fitScore(d, d.guide, viewer).score
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const scopedWalks = await Walk.countDocuments(walkFilter);
    res.json({
      analytics: {
        role: req.user.role,
        totalBookings: bookings.length,
        activeBookings: active.length,
        totalWalks: scopedWalks,
        spotsOpen: walks.reduce((s, d) => s + d.spotsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byHabitat, byDifficulty, byLocation, topWalks
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

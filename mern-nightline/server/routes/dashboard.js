const express = require('express');
const Booking = require('../models/Booking');
const Departure = require('../models/Departure');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

router.get('/analytics', auth, async (req, res, next) => {
  try {
    let bookingFilter = {};
    let departureFilter = { status: 'active' };
    if (req.user.role === 'member') bookingFilter = { member: req.user.id };
    else if (req.user.role === 'conductor') {
      const mine = await Departure.find({ conductor: req.user.id }).select('_id');
      bookingFilter = { departure: { $in: mine.map((d) => d._id) } };
      departureFilter = { conductor: req.user.id };
    }
    const bookings = await Booking.find(bookingFilter).populate('departure');
    const active = bookings.filter((b) => b.status !== 'cancelled');
    const byStatus = {};
    const byCoach = {};
    const byRoute = {};
    const byFromCity = {};
    for (const b of bookings) {
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      if (b.departure) {
        byCoach[b.departure.coachType] = (byCoach[b.departure.coachType] || 0) + 1;
        const route = `${b.departure.fromCity} to ${b.departure.toCity}`;
        byRoute[route] = (byRoute[route] || 0) + 1;
        byFromCity[b.departure.fromCity] = (byFromCity[b.departure.fromCity] || 0) + 1;
      }
    }
    const viewer = await User.findById(req.user.id).lean();
    const departures = await Departure.find({ status: 'active' }).populate('conductor').lean();
    const topDepartures = departures
      .map((d) => ({
        id: d._id, title: d.title, trainName: d.trainName, fromCity: d.fromCity, toCity: d.toCity,
        coachType: d.coachType, berthsLeft: d.berthsLeft, priceInr: d.priceInr,
        score: fitScore(d, d.conductor, viewer).score
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const scopedDepartures = await Departure.countDocuments(departureFilter);
    res.json({
      analytics: {
        role: req.user.role,
        totalBookings: bookings.length,
        activeBookings: active.length,
        totalDepartures: scopedDepartures,
        berthsOpen: departures.reduce((s, d) => s + d.berthsLeft, 0),
        revenueInr: active.reduce((s, b) => s + (b.totalInr || 0), 0),
        avgScore: active.length ? Math.round(active.reduce((s, b) => s + (b.scoreAtBooking || 0), 0) / active.length) : 0,
        byStatus, byCoach, byRoute, byFromCity, topDepartures
      }
    });
  } catch (e) { next(e); }
});
module.exports = router;

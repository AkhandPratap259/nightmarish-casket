const express = require('express');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');
const { rideScore } = require('../lib/ride');
const router = express.Router();

// GET /api/dashboard/analytics — scoped by role:
// rider: own bookings; driver: own rides; admin: everything.
router.get('/analytics', auth, async (req, res) => {
  let rideFilter = {};
  let bookingFilter = {};
  if (req.user.role === 'driver') {
    const mine = await Ride.find({ driver: req.user.id }, '_id');
    rideFilter = { driver: req.user.id };
    bookingFilter = { ride: { $in: mine.map((r) => r._id) } };
  } else if (req.user.role === 'rider') {
    bookingFilter = { user: req.user.id };
  }
  const [rides, bookings] = await Promise.all([
    Ride.find(rideFilter).lean(),
    Booking.find(bookingFilter).populate('ride', 'origin destination date departureTime pricePerSeat co2PerSeatKg').sort({ createdAt: -1 })
  ]);
  const active = bookings.filter((b) => b.status !== 'cancelled');
  const revenue = active.reduce((s, b) => s + b.total, 0);
  const co2Saved = active.reduce((s, b) => s + (b.ride ? b.ride.co2PerSeatKg * b.seats : 0), 0);
  const seatsBooked = active.reduce((s, b) => s + b.seats, 0);
  const byStatus = { booked: 0, confirmed: 0, completed: 0, cancelled: 0 };
  bookings.forEach((b) => { byStatus[b.status] = (byStatus[b.status] || 0) + 1; });
  const byRoute = {};
  active.forEach((b) => {
    const name = b.ride ? `${b.ride.origin} → ${b.ride.destination}` : 'Unknown route';
    byRoute[name] = byRoute[name] || { bookings: 0, revenue: 0, seats: 0 };
    byRoute[name].bookings += 1;
    byRoute[name].revenue += b.total;
    byRoute[name].seats += b.seats;
  });
  const prices = rides.map((r) => r.pricePerSeat).sort((a, b) => a - b);
  const median = prices.length ? (prices.length % 2 ? prices[Math.floor(prices.length / 2)] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) : 0;
  const scored = rides.map((r) => ({ id: r._id, name: `${r.origin} → ${r.destination}`, score: rideScore(r, median).score }));
  scored.sort((a, b) => b.score - a.score);
  const upcoming = active.filter((b) => b.ride && new Date(b.ride.date) >= new Date(new Date().setHours(0, 0, 0, 0))).slice(0, 5);
  res.json({
    counts: { rides: rides.length, bookings: bookings.length, activeBookings: active.length, revenue, co2Saved: Math.round(co2Saved * 10) / 10, seatsBooked, seatsLeft: rides.reduce((s, r) => s + r.seatsLeft, 0) },
    byStatus,
    byRoute: Object.entries(byRoute).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.bookings - a.bookings),
    topRides: scored.slice(0, 5),
    avgScore: scored.length ? Math.round(scored.reduce((s, x) => s + x.score, 0) / scored.length) : 0,
    upcoming: upcoming.map((b) => ({ id: b._id, route: b.ride ? `${b.ride.origin} → ${b.ride.destination}` : 'Unknown route', date: b.ride.date, departureTime: b.ride.departureTime, seats: b.seats, status: b.status, total: b.total }))
  });
});

module.exports = router;

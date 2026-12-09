const express = require('express');
const Site = require('../models/Site');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');
const { moonPhase, skyScore } = require('../lib/sky');
const router = express.Router();

// GET /api/dashboard/analytics — scoped by role:
// camper: own bookings; host: own sites; admin: everything.
router.get('/analytics', auth, async (req, res) => {
  const moon = moonPhase();
  let siteFilter = {};
  let bookingFilter = {};
  if (req.user.role === 'host') {
    const mine = await Site.find({ host: req.user.id }, '_id');
    siteFilter = { host: req.user.id };
    bookingFilter = { site: { $in: mine.map((s) => s._id) } };
  } else if (req.user.role === 'camper') {
    bookingFilter = { user: req.user.id };
  }
  const [sites, bookings] = await Promise.all([
    Site.find(siteFilter).lean(),
    Booking.find(bookingFilter).populate('site', 'name pricePerNight').sort({ from: 1 })
  ]);
  const active = bookings.filter((b) => b.status !== 'cancelled');
  const revenue = active.reduce((s, b) => s + b.total, 0);
  const byStatus = { booked: 0, 'checked-in': 0, completed: 0, cancelled: 0 };
  bookings.forEach((b) => { byStatus[b.status] = (byStatus[b.status] || 0) + 1; });
  const bySite = {};
  active.forEach((b) => {
    const name = b.site ? b.site.name : 'Unknown site';
    bySite[name] = bySite[name] || { bookings: 0, revenue: 0 };
    bySite[name].bookings += 1;
    bySite[name].revenue += b.total;
  });
  const prices = sites.map((s) => s.pricePerNight).sort((a, b) => a - b);
  const median = prices.length ? (prices.length % 2 ? prices[Math.floor(prices.length / 2)] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) : 0;
  const scored = sites.map((s) => ({ name: s.name, score: skyScore(s, moon.illumination, median).score }));
  scored.sort((a, b) => b.score - a.score);
  const upcoming = active.filter((b) => new Date(b.from) >= new Date(new Date().setHours(0, 0, 0, 0))).slice(0, 5);
  res.json({
    counts: { sites: sites.length, bookings: bookings.length, activeBookings: active.length, revenue },
    byStatus,
    bySite: Object.entries(bySite).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.bookings - a.bookings),
    topSkies: scored.slice(0, 5),
    avgScore: scored.length ? Math.round(scored.reduce((s, x) => s + x.score, 0) / scored.length) : 0,
    moonTonight: moon,
    upcoming: upcoming.map((b) => ({ id: b._id, site: b.site ? b.site.name : 'Unknown site', from: b.from, nights: b.nights, pitchNo: b.pitchNo, status: b.status, total: b.total }))
  });
});

module.exports = router;

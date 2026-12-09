const express = require('express');
const mongoose = require('mongoose');
const Site = require('../models/Site');
const Booking = require('../models/Booking');
const { auth, requireRole } = require('../middleware/auth');
const { addDays, isoDay } = require('../lib/sky');
const router = express.Router();

const STATUS_FLOW = { booked: 'checked-in', 'checked-in': 'completed' };

function canSee(booking, user) {
  return booking.user._id.toString() === user.id || user.role === 'admin';
}

// GET /api/bookings — mine; hosts see bookings on their sites; admins see all
router.get('/', auth, async (req, res) => {
  let filter = { user: req.user.id };
  if (req.user.role === 'admin') filter = {};
  if (req.user.role === 'host') {
    const mine = await Site.find({ host: req.user.id }, '_id');
    filter = { site: { $in: mine.map((s) => s._id) } };
  }
  const bookings = await Booking.find(filter)
    .populate('site', 'name location state pricePerNight')
    .populate('user', 'name email')
    .sort({ from: 1 });
  res.json({ bookings });
});

// POST /api/bookings — atomic pitch claim.
// The claim is a single findOneAndUpdate per pitch: it only succeeds when
// no overlapping reservation exists for that pitch, so two concurrent
// requests for the last free pitch cannot both win — the loser gets 409.
router.post('/', auth, async (req, res) => {
  const { siteId, from, nights, guests } = req.body || {};
  if (!siteId || !from) return res.status(400).json({ message: 'Site and arrival date are required' });
  const nightCount = Math.max(1, Math.min(14, Number(nights) || 1));
  const guestCount = Math.max(1, Math.min(8, Number(guests) || 2));
  const start = new Date(`${from}T00:00:00`);
  if (Number.isNaN(start.getTime())) return res.status(400).json({ message: 'Use a YYYY-MM-DD date' });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (start < today) return res.status(400).json({ message: 'Arrival date cannot be in the past' });
  const end = addDays(start, nightCount);
  const site = await Site.findById(siteId);
  if (!site) return res.status(404).json({ message: 'No campsite with that id' });

  const bookingId = new mongoose.Types.ObjectId();
  let pitch = null;
  for (let p = 1; p <= site.pitches; p += 1) {
    const claimed = await Site.findOneAndUpdate(
      { _id: site._id, reservations: { $not: { $elemMatch: { pitch: p, from: { $lt: end }, to: { $gt: start } } } } },
      { $push: { reservations: { pitch: p, from: start, to: end, booking: bookingId } } },
      { new: true }
    );
    if (claimed) { pitch = p; break; }
  }
  if (!pitch) return res.status(409).json({ message: 'No pitch is free for those nights — try different dates' });
  const total = site.pricePerNight * nightCount;
  let booking;
  try {
    booking = await Booking.create({
      _id: bookingId, site: site._id, user: req.user.id, pitchNo: pitch,
      from: start, to: end, nights: nightCount, guests: guestCount, total, status: 'booked'
    });
  } catch (err) {
    await Site.updateOne({ _id: site._id }, { $pull: { reservations: { booking: bookingId } } });
    throw err;
  }
  const io = req.app.get('io');
  if (io) io.to('starcamp').emit('booking', { site: site.name, from: isoDay(start), nights: nightCount, pitch });
  res.status(201).json({ booking });
});

// PATCH /api/bookings/:id/cancel — frees the pitch (removes the reservation)
router.patch('/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('site', 'host name').populate('user', 'name');
  if (!booking) return res.status(404).json({ message: 'No booking with that id' });
  const isHost = booking.site.host && booking.site.host.toString() === req.user.id;
  if (!canSee(booking, req.user) && !isHost) return res.status(403).json({ message: 'That booking is not yours' });
  if (booking.status === 'cancelled') return res.status(409).json({ message: 'That booking is already cancelled' });
  if (booking.status === 'completed') return res.status(409).json({ message: 'A completed stay cannot be cancelled' });
  booking.status = 'cancelled';
  await booking.save();
  await Site.updateOne({ _id: booking.site._id }, { $pull: { reservations: { booking: booking._id } } });
  const io = req.app.get('io');
  if (io) io.to('starcamp').emit('booking-cancelled', { site: booking.site.name, from: isoDay(booking.from) });
  res.json({ booking });
});

// PATCH /api/bookings/:id/advance — host of the site or admin moves the stay on
router.patch('/:id/advance', auth, requireRole('host', 'admin'), async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('site', 'host name');
  if (!booking) return res.status(404).json({ message: 'No booking with that id' });
  const isHost = booking.site.host && booking.site.host.toString() === req.user.id;
  if (req.user.role !== 'admin' && !isHost) return res.status(403).json({ message: 'Only the site host can move this stay on' });
  const next = STATUS_FLOW[booking.status];
  if (!next) return res.status(409).json({ message: `A ${booking.status} stay cannot move on` });
  booking.status = next;
  await booking.save();
  const io = req.app.get('io');
  if (io) io.to('starcamp').emit('booking-advanced', { site: booking.site.name, status: next });
  res.json({ booking });
});

module.exports = router;

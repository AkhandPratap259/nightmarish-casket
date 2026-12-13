const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Hike = require('../models/Hike');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
const NEXT = { booked: 'briefed', briefed: 'on-trail', 'on-trail': 'completed' };

function shape(b) {
  const h = b.hike && b.hike.title ? b.hike : null;
  return {
    id: b._id, status: b.status, note: b.note, totalInr: b.totalInr, createdAt: b.createdAt,
    hike: h ? {
      id: h._id, title: h.title, terrain: h.terrain, city: h.city, difficulty: h.difficulty,
      distanceKm: h.distanceKm, elevationGainM: h.elevationGainM, priceInr: h.priceInr,
      startsAt: h.startsAt, durationMins: h.durationMins,
      host: h.host && h.host.name ? { id: h.host._id, name: h.host.name } : h.host
    } : null,
    member: b.member && b.member.name ? { id: b.member._id, name: b.member.name, city: b.member.city } : b.member
  };
}
const populate = (q) => q.populate({ path: 'hike', populate: { path: 'host', select: 'name' } }).populate('member', 'name city');

router.get('/', auth, async (req, res) => {
  let bookings;
  if (req.user.role === 'admin') {
    bookings = await populate(Booking.find({}).sort({ createdAt: -1 })).lean();
  } else if (req.user.role === 'host') {
    const mine = await Hike.find({ host: req.user.id }).select('_id').lean();
    bookings = await populate(Booking.find({ hike: { $in: mine.map((h) => h._id) } }).sort({ createdAt: -1 })).lean();
  } else {
    bookings = await populate(Booking.find({ member: req.user.id }).sort({ createdAt: -1 })).lean();
  }
  res.json({ bookings: bookings.map(shape), count: bookings.length });
});

// Atomic spot claim: one conditional update takes the spot, so two hikers
// racing for the last spot produce exactly one winner.
router.post('/', auth, requireRole('member', 'admin'), async (req, res) => {
  const { hikeId, note } = req.body || {};
  if (!mongoose.isValidObjectId(hikeId)) return res.status(404).json({ message: 'Hike not found' });
  const existing = await Booking.findOne({ hike: hikeId, member: req.user.id, status: { $ne: 'cancelled' } });
  if (existing) return res.status(409).json({ message: 'You already hold a spot on this hike' });
  const h = await Hike.findOneAndUpdate(
    { _id: hikeId, status: 'open', spotsLeft: { $gt: 0 }, startsAt: { $gt: new Date() } },
    { $inc: { spotsLeft: -1 } },
    { new: true }
  );
  if (!h) {
    const found = await Hike.findById(hikeId);
    if (!found) return res.status(404).json({ message: 'Hike not found' });
    return res.status(409).json({ message: found.status !== 'open' ? 'This hike is not open' : found.spotsLeft <= 0 ? 'Every spot on this hike is taken' : 'This hike has already set off' });
  }
  try {
    const booking = await Booking.create({ hike: h._id, member: req.user.id, note: String(note || '').trim(), totalInr: h.priceInr });
    const full = await populate(Booking.findById(booking._id)).lean();
    const io = req.app.get('io');
    if (io) io.to('waymark').emit('booking:new', { title: h.title, spotsLeft: h.spotsLeft });
    res.status(201).json({ booking: shape(full), spotsLeft: h.spotsLeft });
  } catch (err) {
    await Hike.updateOne({ _id: h._id }, { $inc: { spotsLeft: 1 } });
    if (err.code === 11000) return res.status(409).json({ message: 'You already hold a spot on this hike' });
    throw err;
  }
});

router.patch('/:id/advance', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
  const booking = await Booking.findById(req.params.id).populate('hike', 'host title');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  const next = NEXT[booking.status];
  if (!next) return res.status(409).json({ message: `A ${booking.status} booking cannot move forward` });
  const isMember = String(booking.member) === String(req.user.id);
  const isHost = booking.hike && String(booking.hike.host) === String(req.user.id);
  // The guide briefs the group and signs the hike completed; the hiker
  // confirms they are on the trail.
  if (next === 'on-trail') {
    if (!isMember && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the hiker can confirm they are on the trail' });
  } else if (!isHost && req.user.role !== 'admin') {
    return res.status(403).json({ message: next === 'briefed' ? 'Only the guide can brief the group' : 'Only the guide can sign a hike completed' });
  }
  booking.status = next;
  await booking.save();
  const io = req.app.get('io');
  if (io) io.to('waymark').emit('booking:advanced', { title: booking.hike.title, status: next });
  res.json({ ok: true, status: booking.status });
});

router.patch('/:id/cancel', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
  const booking = await Booking.findById(req.params.id).populate('hike', 'host');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  const isMember = String(booking.member) === String(req.user.id);
  const isHost = booking.hike && String(booking.hike.host) === String(req.user.id);
  if (!isMember && !isHost && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the hiker or guide can cancel this booking' });
  if (booking.status === 'cancelled') return res.status(409).json({ message: 'This booking is already cancelled' });
  if (booking.status === 'completed') return res.status(409).json({ message: 'A completed hike cannot be cancelled' });
  booking.status = 'cancelled';
  await booking.save();
  await Hike.updateOne({ _id: booking.hike._id, status: 'open' }, { $inc: { spotsLeft: 1 } });
  res.json({ ok: true, status: booking.status });
});

module.exports = router;

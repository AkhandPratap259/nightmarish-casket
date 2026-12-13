const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
const NEXT = { booked: 'shaped', shaped: 'annealing', annealing: 'ready' };

function shape(b) {
  const s = b.session && b.session.title ? b.session : null;
  return {
    id: b._id, status: b.status, note: b.note, totalInr: b.totalInr, createdAt: b.createdAt,
    session: s ? {
      id: s._id, title: s.title, technique: s.technique, city: s.city, level: s.level,
      palette: s.palette || [], priceInr: s.priceInr, startsAt: s.startsAt, durationMins: s.durationMins,
      host: s.host && s.host.name ? { id: s.host._id, name: s.host.name } : s.host
    } : null,
    member: b.member && b.member.name ? { id: b.member._id, name: b.member.name, city: b.member.city } : b.member
  };
}
const populate = (q) => q.populate({ path: 'session', populate: { path: 'host', select: 'name' } }).populate('member', 'name city');

router.get('/', auth, async (req, res) => {
  let bookings;
  if (req.user.role === 'admin') {
    bookings = await populate(Booking.find({}).sort({ createdAt: -1 })).lean();
  } else if (req.user.role === 'host') {
    const mine = await Session.find({ host: req.user.id }).select('_id').lean();
    bookings = await populate(Booking.find({ session: { $in: mine.map((s) => s._id) } }).sort({ createdAt: -1 })).lean();
  } else {
    bookings = await populate(Booking.find({ member: req.user.id }).sort({ createdAt: -1 })).lean();
  }
  res.json({ bookings: bookings.map(shape), count: bookings.length });
});

// Atomic station claim: one conditional update takes the station, so two
// members racing for the last station produce exactly one winner.
router.post('/', auth, requireRole('member', 'admin'), async (req, res) => {
  const { sessionId, note } = req.body || {};
  if (!mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
  const existing = await Booking.findOne({ session: sessionId, member: req.user.id, status: { $ne: 'cancelled' } });
  if (existing) return res.status(409).json({ message: 'You already hold a station in this session' });
  const s = await Session.findOneAndUpdate(
    { _id: sessionId, status: 'open', stationsLeft: { $gt: 0 }, startsAt: { $gt: new Date() } },
    { $inc: { stationsLeft: -1 } },
    { new: true }
  );
  if (!s) {
    const found = await Session.findById(sessionId);
    if (!found) return res.status(404).json({ message: 'Session not found' });
    return res.status(409).json({ message: found.status !== 'open' ? 'This session is not open' : found.stationsLeft <= 0 ? 'Every station in this session is taken' : 'This session has already started' });
  }
  try {
    const booking = await Booking.create({ session: s._id, member: req.user.id, note: String(note || '').trim(), totalInr: s.priceInr });
    const full = await populate(Booking.findById(booking._id)).lean();
    const io = req.app.get('io');
    if (io) io.to('prisma').emit('booking:new', { title: s.title, stationsLeft: s.stationsLeft });
    res.status(201).json({ booking: shape(full), stationsLeft: s.stationsLeft });
  } catch (err) {
    await Session.updateOne({ _id: s._id }, { $inc: { stationsLeft: 1 } });
    if (err.code === 11000) return res.status(409).json({ message: 'You already hold a station in this session' });
    throw err;
  }
});

router.patch('/:id/advance', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
  const booking = await Booking.findById(req.params.id).populate('session', 'host title');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  const next = NEXT[booking.status];
  if (!next) return res.status(409).json({ message: `A ${booking.status} piece cannot move forward` });
  const isMember = String(booking.member) === String(req.user.id);
  const isHost = booking.session && String(booking.session.host) === String(req.user.id);
  // The maker shapes their piece; the instructor runs the annealer and
  // signs the piece ready for collection.
  if (next === 'shaped') {
    if (!isMember && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the maker can mark their piece shaped' });
  } else if (!isHost && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the instructor can move a piece through the annealer' });
  }
  booking.status = next;
  await booking.save();
  const io = req.app.get('io');
  if (io) io.to('prisma').emit('booking:advanced', { title: booking.session.title, status: next });
  res.json({ ok: true, status: booking.status });
});

router.patch('/:id/cancel', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
  const booking = await Booking.findById(req.params.id).populate('session', 'host');
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  const isMember = String(booking.member) === String(req.user.id);
  const isHost = booking.session && String(booking.session.host) === String(req.user.id);
  if (!isMember && !isHost && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the maker or instructor can cancel this booking' });
  if (booking.status === 'cancelled') return res.status(409).json({ message: 'This booking is already cancelled' });
  if (booking.status === 'ready') return res.status(409).json({ message: 'A ready piece cannot be cancelled' });
  booking.status = 'cancelled';
  await booking.save();
  await Session.updateOne({ _id: booking.session._id, status: 'open' }, { $inc: { stationsLeft: 1 } });
  res.json({ ok: true, status: booking.status });
});

module.exports = router;

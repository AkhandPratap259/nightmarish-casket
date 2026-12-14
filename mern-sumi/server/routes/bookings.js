const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { booked: 'prepared', prepared: 'in-session', 'in-session': 'completed' };

function presentBooking(b) {
  const o = b.toObject ? b.toObject() : b;
  return o;
}

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'member') filter = { member: req.user.id };
    else if (req.user.role === 'host') {
      const mine = await Session.find({ instructor: req.user.id }).select('_id');
      filter = { session: { $in: mine.map((s) => s._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'session', populate: { path: 'instructor', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings: bookings.map(presentBooking) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { sessionId, note } = req.body || {};
    if (!sessionId || !mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
    const existing = await Booking.findOne({ session: sessionId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a seat in this session' });
    // Atomic seat claim: the conditional update only succeeds while a seat
    // remains, so two concurrent bookings for the last seat cannot both win.
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, status: 'active', seatsLeft: { $gt: 0 } },
      { $inc: { seatsLeft: -1 } },
      { new: true }
    ).populate('instructor');
    if (!session) {
      const found = await Session.findById(sessionId);
      if (!found) return res.status(404).json({ message: 'Session not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This session has been cancelled' });
      return res.status(409).json({ message: 'This session is full' });
    }
    try {
      const member = await User.findById(req.user.id).lean();
      const { score } = fitScore(session.toObject(), session.instructor, member);
      const booking = await Booking.create({
        session: session._id, member: req.user.id, note: note || '',
        scoreAtBooking: score, totalInr: session.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: session.title, seatsLeft: session.seatsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'session', populate: { path: 'instructor', select: 'name ratingAvg ratingCount' } })
        .populate('member', 'name email role');
      res.status(201).json({ booking: presentBooking(populated), seatsLeft: session.seatsLeft });
    } catch (e) {
      await Session.updateOne({ _id: session._id }, { $inc: { seatsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a seat in this session' });
      throw e;
    }
  } catch (e) { next(e); }
});

router.patch('/:id/advance', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('session');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const nextStatus = NEXT[booking.status];
    if (!nextStatus) return res.status(409).json({ message: `A ${booking.status} booking cannot advance` });
    const isInstructor = req.user.role === 'admin' || String(booking.session.instructor) === String(req.user.id);
    const isMember = String(booking.member) === String(req.user.id);
    // booked -> prepared and in-session -> completed are instructor steps;
    // prepared -> in-session is the member confirming they are at the table.
    if (nextStatus === 'in-session') {
      if (!isMember) return res.status(403).json({ message: 'Only the member can confirm they are in session' });
    } else if (!isInstructor || req.user.role === 'member') {
      return res.status(403).json({ message: 'Only the instructor can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.session.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'session', populate: { path: 'instructor', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role');
    res.json({ booking: presentBooking(populated) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('session');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isMember = String(booking.member) === String(req.user.id);
    const isInstructor = String(booking.session.instructor) === String(req.user.id);
    if (!isMember && !isInstructor && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the seat, capped at the session total.
    await Session.updateOne(
      { _id: booking.session._id, seatsLeft: { $lt: booking.session.seatsTotal } },
      { $inc: { seatsLeft: 1 } }
    );
    const updated = await Session.findById(booking.session._id);
    res.json({ booking, seatsLeft: updated ? updated.seatsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

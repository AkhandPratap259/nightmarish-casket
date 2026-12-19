const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { booked: 'proofed', proofed: 'on-press', 'on-press': 'completed' };

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'member') filter = { member: req.user.id };
    else if (req.user.role === 'printmaker') {
      const mine = await Session.find({ printmaker: req.user.id }).select('_id');
      filter = { session: { $in: mine.map((d) => d._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'session', populate: { path: 'printmaker', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { sessionId, note } = req.body || {};
    if (!sessionId || !mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
    const existing = await Booking.findOne({ session: sessionId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a press bed on this session' });
    // Atomic press-bed claim: the conditional update only succeeds while a bed
    // remains, so two concurrent bookings for the last bed cannot both win.
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, status: 'active', bedsLeft: { $gt: 0 } },
      { $inc: { bedsLeft: -1 } },
      { new: true }
    ).populate('printmaker');
    if (!session) {
      const found = await Session.findById(sessionId);
      if (!found) return res.status(404).json({ message: 'Session not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This session has been cancelled' });
      return res.status(409).json({ message: 'This session is full' });
    }
    try {
      const member = await User.findById(req.user.id).lean();
      const { score } = fitScore(session.toObject(), session.printmaker, member);
      const booking = await Booking.create({
        session: session._id, member: req.user.id,
        note: note || '', scoreAtBooking: score, totalInr: session.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: session.title, bedsLeft: session.bedsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'session', populate: { path: 'printmaker', select: 'name ratingAvg ratingCount' } })
        .populate('member', 'name email role');
      res.status(201).json({ booking: populated, bedsLeft: session.bedsLeft });
    } catch (e) {
      await Session.updateOne({ _id: session._id }, { $inc: { bedsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a press bed on this session' });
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
    const isAdmin = req.user.role === 'admin';
    const isPrintmaker = String(booking.session.printmaker) === String(req.user.id);
    const isMember = String(booking.member) === String(req.user.id);
    // booked -> proofed is the member proofing their plate; proofed
    // -> on-press and on-press -> completed are the owning printmaker's steps.
    if (nextStatus === 'proofed') {
      if (!isMember && !isAdmin) return res.status(403).json({ message: 'Only the member can get proofed' });
    } else if (!isPrintmaker && !isAdmin) {
      return res.status(403).json({ message: 'Only the owning printmaker can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.session.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'session', populate: { path: 'printmaker', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role');
    res.json({ booking: populated });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('session');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isMember = String(booking.member) === String(req.user.id);
    const isPrintmaker = String(booking.session.printmaker) === String(req.user.id);
    if (!isMember && !isPrintmaker && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the press bed, capped at the session total.
    await Session.updateOne(
      { _id: booking.session._id, bedsLeft: { $lt: booking.session.bedsTotal } },
      { $inc: { bedsLeft: 1 } }
    );
    const updated = await Session.findById(booking.session._id);
    res.json({ booking, bedsLeft: updated ? updated.bedsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

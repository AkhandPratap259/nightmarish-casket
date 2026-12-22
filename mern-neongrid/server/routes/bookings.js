const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { reserved: 'checked-in', "checked-in": 'playing', 'playing': 'completed' };

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'player') filter = { player: req.user.id };
    else if (req.user.role === 'host') {
      const mine = await Session.find({ host: req.user.id }).select('_id');
      filter = { session: { $in: mine.map((d) => d._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'session', populate: { path: 'host', select: 'name ratingAvg ratingCount' } })
      .populate('player', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('player'), async (req, res, next) => {
  try {
    const { sessionId, note } = req.body || {};
    if (!sessionId || !mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
    const existing = await Booking.findOne({ session: sessionId, player: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a station on this session' });
    // Atomic station claim: the conditional update only succeeds while a station
    // remains, so two concurrent bookings for the last bed cannot both win.
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, status: 'active', stationsLeft: { $gt: 0 } },
      { $inc: { stationsLeft: -1 } },
      { new: true }
    ).populate('host');
    if (!session) {
      const found = await Session.findById(sessionId);
      if (!found) return res.status(404).json({ message: 'Session not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This session has been cancelled' });
      return res.status(409).json({ message: 'This session is full' });
    }
    try {
      const player = await User.findById(req.user.id).lean();
      const { score } = fitScore(session.toObject(), session.host, player);
      const booking = await Booking.create({
        session: session._id, player: req.user.id,
        note: note || '', scoreAtBooking: score, totalInr: session.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: session.title, stationsLeft: session.stationsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'session', populate: { path: 'host', select: 'name ratingAvg ratingCount' } })
        .populate('player', 'name email role');
      res.status(201).json({ booking: populated, stationsLeft: session.stationsLeft });
    } catch (e) {
      await Session.updateOne({ _id: session._id }, { $inc: { stationsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a station on this session' });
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
    const isHost = String(booking.session.host) === String(req.user.id);
    const isPlayer = String(booking.player) === String(req.user.id);
    // booked -> stationed is the player proofing their plate; stationed
    // -> playing and playing -> completed are the owning host's steps.
    if (nextStatus === 'checked-in') {
      if (!isPlayer && !isAdmin) return res.status(403).json({ message: 'Only the player can get stationed' });
    } else if (!isHost && !isAdmin) {
      return res.status(403).json({ message: 'Only the owning host can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.session.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'session', populate: { path: 'host', select: 'name ratingAvg ratingCount' } })
      .populate('player', 'name email role');
    res.json({ booking: populated });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('session');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isPlayer = String(booking.player) === String(req.user.id);
    const isHost = String(booking.session.host) === String(req.user.id);
    if (!isPlayer && !isHost && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the station, capped at the session total.
    await Session.updateOne(
      { _id: booking.session._id, stationsLeft: { $lt: booking.session.stationsTotal } },
      { $inc: { stationsLeft: 1 } }
    );
    const updated = await Session.findById(booking.session._id);
    res.json({ booking, stationsLeft: updated ? updated.stationsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

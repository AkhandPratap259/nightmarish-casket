const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Departure = require('../models/Departure');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { booked: 'checked-in', 'checked-in': 'boarded', boarded: 'arrived' };

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'member') filter = { member: req.user.id };
    else if (req.user.role === 'conductor') {
      const mine = await Departure.find({ conductor: req.user.id }).select('_id');
      filter = { departure: { $in: mine.map((d) => d._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'departure', populate: { path: 'conductor', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { departureId, berthType, note } = req.body || {};
    if (!departureId || !mongoose.isValidObjectId(departureId)) return res.status(404).json({ message: 'Departure not found' });
    const existing = await Booking.findOne({ departure: departureId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a berth on this departure' });
    // Atomic berth claim: the conditional update only succeeds while a berth
    // remains, so two concurrent bookings for the last berth cannot both win.
    const departure = await Departure.findOneAndUpdate(
      { _id: departureId, status: 'active', berthsLeft: { $gt: 0 } },
      { $inc: { berthsLeft: -1 } },
      { new: true }
    ).populate('conductor');
    if (!departure) {
      const found = await Departure.findById(departureId);
      if (!found) return res.status(404).json({ message: 'Departure not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This departure has been cancelled' });
      return res.status(409).json({ message: 'This departure is full' });
    }
    try {
      const member = await User.findById(req.user.id).lean();
      const { score } = fitScore(departure.toObject(), departure.conductor, member);
      const booking = await Booking.create({
        departure: departure._id, member: req.user.id,
        berthType: departure.berthTypes.includes(berthType) ? berthType : (member.preferredBerth || ''),
        note: note || '', scoreAtBooking: score, totalInr: departure.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: departure.title, berthsLeft: departure.berthsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'departure', populate: { path: 'conductor', select: 'name ratingAvg ratingCount' } })
        .populate('member', 'name email role');
      res.status(201).json({ booking: populated, berthsLeft: departure.berthsLeft });
    } catch (e) {
      await Departure.updateOne({ _id: departure._id }, { $inc: { berthsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a berth on this departure' });
      throw e;
    }
  } catch (e) { next(e); }
});

router.patch('/:id/advance', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('departure');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const nextStatus = NEXT[booking.status];
    if (!nextStatus) return res.status(409).json({ message: `A ${booking.status} booking cannot advance` });
    const isAdmin = req.user.role === 'admin';
    const isConductor = String(booking.departure.conductor) === String(req.user.id);
    const isMember = String(booking.member) === String(req.user.id);
    // booked -> checked-in is the member checking in; checked-in -> boarded
    // and boarded -> arrived are the conductor's steps on the platform.
    if (nextStatus === 'checked-in') {
      if (!isMember && !isAdmin) return res.status(403).json({ message: 'Only the member can check in' });
    } else if (!isConductor && !isAdmin) {
      return res.status(403).json({ message: 'Only the conductor can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.departure.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'departure', populate: { path: 'conductor', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role');
    res.json({ booking: populated });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('departure');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isMember = String(booking.member) === String(req.user.id);
    const isConductor = String(booking.departure.conductor) === String(req.user.id);
    if (!isMember && !isConductor && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'arrived') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the berth, capped at the departure total.
    await Departure.updateOne(
      { _id: booking.departure._id, berthsLeft: { $lt: booking.departure.berthsTotal } },
      { $inc: { berthsLeft: 1 } }
    );
    const updated = await Departure.findById(booking.departure._id);
    res.json({ booking, berthsLeft: updated ? updated.berthsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

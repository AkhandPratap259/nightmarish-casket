const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Walk = require('../models/Walk');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { booked: 'checked-in', 'checked-in': 'wading', wading: 'completed' };

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'member') filter = { member: req.user.id };
    else if (req.user.role === 'guide') {
      const mine = await Walk.find({ guide: req.user.id }).select('_id');
      filter = { walk: { $in: mine.map((d) => d._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'walk', populate: { path: 'guide', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { walkId, note } = req.body || {};
    if (!walkId || !mongoose.isValidObjectId(walkId)) return res.status(404).json({ message: 'Walk not found' });
    const existing = await Booking.findOne({ walk: walkId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a spot on this walk' });
    // Atomic spot claim: the conditional update only succeeds while a spot
    // remains, so two concurrent bookings for the last spot cannot both win.
    const walk = await Walk.findOneAndUpdate(
      { _id: walkId, status: 'active', spotsLeft: { $gt: 0 } },
      { $inc: { spotsLeft: -1 } },
      { new: true }
    ).populate('guide');
    if (!walk) {
      const found = await Walk.findById(walkId);
      if (!found) return res.status(404).json({ message: 'Walk not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This walk has been cancelled' });
      return res.status(409).json({ message: 'This walk is full' });
    }
    try {
      const member = await User.findById(req.user.id).lean();
      const { score } = fitScore(walk.toObject(), walk.guide, member);
      const booking = await Booking.create({
        walk: walk._id, member: req.user.id,
        note: note || '', scoreAtBooking: score, totalInr: walk.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: walk.title, spotsLeft: walk.spotsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'walk', populate: { path: 'guide', select: 'name ratingAvg ratingCount' } })
        .populate('member', 'name email role');
      res.status(201).json({ booking: populated, spotsLeft: walk.spotsLeft });
    } catch (e) {
      await Walk.updateOne({ _id: walk._id }, { $inc: { spotsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a spot on this walk' });
      throw e;
    }
  } catch (e) { next(e); }
});

router.patch('/:id/advance', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('walk');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const nextStatus = NEXT[booking.status];
    if (!nextStatus) return res.status(409).json({ message: `A ${booking.status} booking cannot advance` });
    const isAdmin = req.user.role === 'admin';
    const isGuide = String(booking.walk.guide) === String(req.user.id);
    const isMember = String(booking.member) === String(req.user.id);
    // booked -> checked-in is the member arriving at the shore; checked-in
    // -> wading and wading -> completed are the owning guide's steps.
    if (nextStatus === 'checked-in') {
      if (!isMember && !isAdmin) return res.status(403).json({ message: 'Only the member can check in' });
    } else if (!isGuide && !isAdmin) {
      return res.status(403).json({ message: 'Only the guide can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.walk.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'walk', populate: { path: 'guide', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role');
    res.json({ booking: populated });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('walk');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isMember = String(booking.member) === String(req.user.id);
    const isGuide = String(booking.walk.guide) === String(req.user.id);
    if (!isMember && !isGuide && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the spot, capped at the walk total.
    await Walk.updateOne(
      { _id: booking.walk._id, spotsLeft: { $lt: booking.walk.spotsTotal } },
      { $inc: { spotsLeft: 1 } }
    );
    const updated = await Walk.findById(booking.walk._id);
    res.json({ booking, spotsLeft: updated ? updated.spotsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

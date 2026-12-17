const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Heat = require('../models/Heat');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();
const NEXT = { booked: 'briefed', briefed: 'on-grid', 'on-grid': 'completed' };

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'member') filter = { member: req.user.id };
    else if (req.user.role === 'marshal') {
      const mine = await Heat.find({ marshal: req.user.id }).select('_id');
      filter = { heat: { $in: mine.map((d) => d._id) } };
    }
    const bookings = await Booking.find(filter)
      .populate({ path: 'heat', populate: { path: 'marshal', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { heatId, note } = req.body || {};
    if (!heatId || !mongoose.isValidObjectId(heatId)) return res.status(404).json({ message: 'Heat not found' });
    const existing = await Booking.findOne({ heat: heatId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ message: 'You already hold a kart on this heat' });
    // Atomic kart claim: the conditional update only succeeds while a kart
    // remains, so two concurrent bookings for the last kart cannot both win.
    const heat = await Heat.findOneAndUpdate(
      { _id: heatId, status: 'active', kartsLeft: { $gt: 0 } },
      { $inc: { kartsLeft: -1 } },
      { new: true }
    ).populate('marshal');
    if (!heat) {
      const found = await Heat.findById(heatId);
      if (!found) return res.status(404).json({ message: 'Heat not found' });
      if (found.status === 'cancelled') return res.status(409).json({ message: 'This heat has been cancelled' });
      return res.status(409).json({ message: 'This heat is full' });
    }
    try {
      const member = await User.findById(req.user.id).lean();
      const { score } = fitScore(heat.toObject(), heat.marshal, member);
      const booking = await Booking.create({
        heat: heat._id, member: req.user.id,
        note: note || '', scoreAtBooking: score, totalInr: heat.priceInr
      });
      const io = req.app.get('io');
      if (io) io.emit('booking:new', { title: heat.title, kartsLeft: heat.kartsLeft });
      const populated = await Booking.findById(booking._id)
        .populate({ path: 'heat', populate: { path: 'marshal', select: 'name ratingAvg ratingCount' } })
        .populate('member', 'name email role');
      res.status(201).json({ booking: populated, kartsLeft: heat.kartsLeft });
    } catch (e) {
      await Heat.updateOne({ _id: heat._id }, { $inc: { kartsLeft: 1 } });
      if (e.code === 11000) return res.status(409).json({ message: 'You already hold a kart on this heat' });
      throw e;
    }
  } catch (e) { next(e); }
});

router.patch('/:id/advance', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('heat');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const nextStatus = NEXT[booking.status];
    if (!nextStatus) return res.status(409).json({ message: `A ${booking.status} booking cannot advance` });
    const isAdmin = req.user.role === 'admin';
    const isMarshal = String(booking.heat.marshal) === String(req.user.id);
    const isMember = String(booking.member) === String(req.user.id);
    // booked -> briefed is the member arriving at the track; briefed
    // -> on-grid and on-grid -> completed are the owning marshal's steps.
    if (nextStatus === 'briefed') {
      if (!isMember && !isAdmin) return res.status(403).json({ message: 'Only the member can check in' });
    } else if (!isMarshal && !isAdmin) {
      return res.status(403).json({ message: 'Only the marshal can take this step' });
    }
    booking.status = nextStatus;
    await booking.save();
    const io = req.app.get('io');
    if (io) io.emit('booking:advanced', { title: booking.heat.title, status: nextStatus });
    const populated = await Booking.findById(booking._id)
      .populate({ path: 'heat', populate: { path: 'marshal', select: 'name ratingAvg ratingCount' } })
      .populate('member', 'name email role');
    res.json({ booking: populated });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Booking not found' });
    const booking = await Booking.findById(req.params.id).populate('heat');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const isMember = String(booking.member) === String(req.user.id);
    const isMarshal = String(booking.heat.marshal) === String(req.user.id);
    if (!isMember && !isMarshal && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You cannot cancel this booking' });
    }
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(409).json({ message: `A ${booking.status} booking cannot be cancelled` });
    }
    booking.status = 'cancelled';
    await booking.save();
    // Restore the kart, capped at the heat total.
    await Heat.updateOne(
      { _id: booking.heat._id, kartsLeft: { $lt: booking.heat.kartsTotal } },
      { $inc: { kartsLeft: 1 } }
    );
    const updated = await Heat.findById(booking.heat._id);
    res.json({ booking, kartsLeft: updated ? updated.kartsLeft : null });
  } catch (e) { next(e); }
});
module.exports = router;

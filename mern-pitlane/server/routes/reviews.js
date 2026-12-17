const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Heat = require('../models/Heat');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/heat/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Heat not found' });
    const reviews = await Review.find({ heat: req.params.id }).populate('member', 'name').sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { heatId, rating, comment } = req.body || {};
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 1 || value > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    if (!heatId || !mongoose.isValidObjectId(heatId)) return res.status(404).json({ message: 'Heat not found' });
    const heat = await Heat.findById(heatId);
    if (!heat) return res.status(404).json({ message: 'Heat not found' });
    const booking = await Booking.findOne({ heat: heatId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (!booking) return res.status(403).json({ message: 'Book a kart before reviewing this heat' });
    if (await Review.findOne({ heat: heatId, member: req.user.id })) {
      return res.status(409).json({ message: 'You have already reviewed this heat' });
    }
    const review = await Review.create({ heat: heatId, member: req.user.id, rating: value, comment: comment || '' });
    // Recompute the marshal rating across every heat they lead.
    const theirHeats = await Heat.find({ marshal: heat.marshal }).select('_id');
    const all = await Review.find({ heat: { $in: theirHeats.map((d) => d._id) } });
    const ratingAvg = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : 0;
    await User.updateOne({ _id: heat.marshal }, { ratingAvg, ratingCount: all.length });
    res.status(201).json({ review, marshalRating: { ratingAvg, ratingCount: all.length } });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'You have already reviewed this heat' });
    next(e);
  }
});
module.exports = router;

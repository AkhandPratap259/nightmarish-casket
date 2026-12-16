const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Walk = require('../models/Walk');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/walk/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Walk not found' });
    const reviews = await Review.find({ walk: req.params.id }).populate('member', 'name').sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { walkId, rating, comment } = req.body || {};
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 1 || value > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    if (!walkId || !mongoose.isValidObjectId(walkId)) return res.status(404).json({ message: 'Walk not found' });
    const walk = await Walk.findById(walkId);
    if (!walk) return res.status(404).json({ message: 'Walk not found' });
    const booking = await Booking.findOne({ walk: walkId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (!booking) return res.status(403).json({ message: 'Book a spot before reviewing this walk' });
    if (await Review.findOne({ walk: walkId, member: req.user.id })) {
      return res.status(409).json({ message: 'You have already reviewed this walk' });
    }
    const review = await Review.create({ walk: walkId, member: req.user.id, rating: value, comment: comment || '' });
    // Recompute the guide rating across every walk they lead.
    const theirWalks = await Walk.find({ guide: walk.guide }).select('_id');
    const all = await Review.find({ walk: { $in: theirWalks.map((d) => d._id) } });
    const ratingAvg = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : 0;
    await User.updateOne({ _id: walk.guide }, { ratingAvg, ratingCount: all.length });
    res.status(201).json({ review, guideRating: { ratingAvg, ratingCount: all.length } });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'You have already reviewed this walk' });
    next(e);
  }
});
module.exports = router;

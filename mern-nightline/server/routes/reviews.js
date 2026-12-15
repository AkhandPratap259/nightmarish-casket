const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Departure = require('../models/Departure');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/departure/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Departure not found' });
    const reviews = await Review.find({ departure: req.params.id }).populate('member', 'name').sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { departureId, rating, comment } = req.body || {};
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 1 || value > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    if (!departureId || !mongoose.isValidObjectId(departureId)) return res.status(404).json({ message: 'Departure not found' });
    const departure = await Departure.findById(departureId);
    if (!departure) return res.status(404).json({ message: 'Departure not found' });
    const booking = await Booking.findOne({ departure: departureId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (!booking) return res.status(403).json({ message: 'Book a berth before reviewing this departure' });
    if (await Review.findOne({ departure: departureId, member: req.user.id })) {
      return res.status(409).json({ message: 'You have already reviewed this departure' });
    }
    const review = await Review.create({ departure: departureId, member: req.user.id, rating: value, comment: comment || '' });
    // Recompute the conductor rating across every departure they run.
    const theirDepartures = await Departure.find({ conductor: departure.conductor }).select('_id');
    const all = await Review.find({ departure: { $in: theirDepartures.map((d) => d._id) } });
    const ratingAvg = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : 0;
    await User.updateOne({ _id: departure.conductor }, { ratingAvg, ratingCount: all.length });
    res.status(201).json({ review, conductorRating: { ratingAvg, ratingCount: all.length } });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'You have already reviewed this departure' });
    next(e);
  }
});
module.exports = router;

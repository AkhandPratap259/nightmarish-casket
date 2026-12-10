const express = require('express');
const Ride = require('../models/Ride');
const Review = require('../models/Review');
const { auth } = require('../middleware/auth');
const router = express.Router();

async function recompute(rideId) {
  const reviews = await Review.find({ ride: rideId });
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  await Ride.updateOne({ _id: rideId }, { ratingAvg: Math.round(avg * 10) / 10, ratingCount: reviews.length });
}

// POST /api/reviews — one review per rider per ride (duplicate = 409)
router.post('/', auth, async (req, res) => {
  const { rideId, rating, comment } = req.body || {};
  if (!rideId) return res.status(400).json({ message: 'Ride is required' });
  const r = Number(rating);
  if (!r || r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be 1 to 5 stars' });
  const ride = await Ride.findById(rideId);
  if (!ride) return res.status(404).json({ message: 'No ride with that id' });
  try {
    const review = await Review.create({ ride: rideId, user: req.user.id, rating: r, comment: (comment || '').slice(0, 500) });
    await recompute(rideId);
    res.status(201).json({ review });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already reviewed this ride' });
    throw err;
  }
});

router.get('/ride/:rideId', async (req, res) => {
  const reviews = await Review.find({ ride: req.params.rideId }).populate('user', 'name').sort({ createdAt: -1 });
  res.json({ reviews });
});

module.exports = router;

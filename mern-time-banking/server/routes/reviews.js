const express = require('express');
const Review = require('../models/Review');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, async (req, res) => {
  const { exchangeId, rating, comment } = req.body || {};
  const r = Number(rating);
  if (!exchangeId || !Number.isInteger(r) || r < 1 || r > 5) {
    return res.status(400).json({ message: 'A rating of 1–5 and an exchange are required' });
  }
  const exchange = await Exchange.findById(exchangeId);
  if (!exchange) return res.status(404).json({ message: 'Exchange not found' });
  if (exchange.status !== 'completed') {
    return res.status(409).json({ message: 'Only completed exchanges can be reviewed' });
  }
  const isRequester = String(exchange.requester) === req.user.id;
  const isProvider = String(exchange.provider) === req.user.id;
  if (!isRequester && !isProvider) {
    return res.status(403).json({ message: 'Only a party to this exchange can review it' });
  }
  const revieweeId = isRequester ? exchange.provider : exchange.requester;
  const existing = await Review.findOne({ exchange: exchangeId, reviewer: req.user.id });
  if (existing) return res.status(409).json({ message: 'You already reviewed this exchange' });
  const review = await Review.create({
    exchange: exchangeId, reviewer: req.user.id, reviewee: revieweeId,
    rating: r, comment: (comment || '').trim()
  });
  // Recompute the reviewee's average from all of their reviews.
  const all = await Review.find({ reviewee: revieweeId });
  const avg = all.reduce((s, x) => s + x.rating, 0) / all.length;
  await User.findByIdAndUpdate(revieweeId, { ratingAvg: Math.round(avg * 10) / 10, ratingCount: all.length });
  res.status(201).json({ review });
});

router.get('/user/:id', async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.id })
    .populate('reviewer', 'name')
    .populate('exchange', 'hours')
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ reviews });
});

module.exports = router;

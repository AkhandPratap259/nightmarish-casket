const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Claim = require('../models/Claim');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/exchange/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Exchange not found' });
  const reviews = await Review.find({ exchange: req.params.id }).sort({ createdAt: -1 }).populate('member', 'name city').lean();
  res.json({ reviews: reviews.map((r) => ({ id: r._id, rating: r.rating, comment: r.comment, member: r.member ? { name: r.member.name, city: r.member.city } : null, createdAt: r.createdAt })), count: reviews.length });
});

router.post('/', auth, requireRole('member', 'admin'), async (req, res) => {
  const { exchangeId, rating, comment } = req.body || {};
  if (!mongoose.isValidObjectId(exchangeId)) return res.status(404).json({ message: 'Exchange not found' });
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
  const ex = await Exchange.findById(exchangeId);
  if (!ex) return res.status(404).json({ message: 'Exchange not found' });
  const claim = await Claim.findOne({ exchange: exchangeId, member: req.user.id, status: { $ne: 'cancelled' } });
  if (!claim) return res.status(403).json({ message: 'Only members who claimed a slot can review this exchange' });
  if (await Review.findOne({ exchange: exchangeId, member: req.user.id })) return res.status(409).json({ message: 'You have already reviewed this exchange' });
  const review = await Review.create({ exchange: exchangeId, member: req.user.id, rating: stars, comment: String(comment || '').trim() });
  // Recompute the host's rating from every review across their exchanges.
  const hostExchanges = await Exchange.find({ host: ex.host }).select('_id').lean();
  const all = await Review.find({ exchange: { $in: hostExchanges.map((e) => e._id) } }).select('rating').lean();
  const avg = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : 0;
  await User.updateOne({ _id: ex.host }, { ratingAvg: avg, ratingCount: all.length });
  res.status(201).json({ review: { id: review._id, rating: review.rating, comment: review.comment }, hostRating: { avg, count: all.length } });
});

module.exports = router;

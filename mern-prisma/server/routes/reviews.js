const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/session/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
  const reviews = await Review.find({ session: req.params.id }).sort({ createdAt: -1 }).populate('member', 'name city').lean();
  res.json({
    reviews: reviews.map((r) => ({ id: r._id, rating: r.rating, comment: r.comment, member: r.member ? { name: r.member.name, city: r.member.city } : null, createdAt: r.createdAt })),
    count: reviews.length
  });
});

router.post('/', auth, requireRole('member', 'admin'), async (req, res) => {
  const { sessionId, rating, comment } = req.body || {};
  if (!mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
  const s = await Session.findById(sessionId);
  if (!s) return res.status(404).json({ message: 'Session not found' });
  const booking = await Booking.findOne({ session: sessionId, member: req.user.id, status: { $ne: 'cancelled' } });
  if (!booking) return res.status(403).json({ message: 'Only members who booked a station can review this session' });
  if (await Review.findOne({ session: sessionId, member: req.user.id })) return res.status(409).json({ message: 'You have already reviewed this session' });
  const review = await Review.create({ session: sessionId, member: req.user.id, rating: stars, comment: String(comment || '').trim() });
  // Recompute the instructor's rating from every review across their sessions.
  const hostSessions = await Session.find({ host: s.host }).select('_id').lean();
  const all = await Review.find({ session: { $in: hostSessions.map((x) => x._id) } }).select('rating').lean();
  const avg = all.length ? Math.round((all.reduce((sum, r) => sum + r.rating, 0) / all.length) * 10) / 10 : 0;
  await User.updateOne({ _id: s.host }, { ratingAvg: avg, ratingCount: all.length });
  res.status(201).json({ review: { id: review._id, rating: review.rating, comment: review.comment }, hostRating: { avg, count: all.length } });
});

module.exports = router;

const express = require('express');
const Review = require('../models/Review');
const Signup = require('../models/Signup');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Reviews can only be left for someone you shared an attended shift
// with — ratings are earned on real shifts, not invented.
router.post('/', auth, async (req, res) => {
  const { shift, reviewee, rating, comment } = req.body || {};
  if (!shift || !reviewee || !rating) {
    return res.status(400).json({ message: 'Shift, person and a rating are required' });
  }
  if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be 1–5' });
  if (reviewee === req.user.id) {
    return res.status(400).json({ message: 'You cannot review yourself' });
  }
  const shared = await Signup.findOne({ shift, volunteer: req.user.id, status: 'attended' })
    && await Signup.findOne({ shift, volunteer: reviewee, status: 'attended' });
  if (!shared) {
    return res.status(403).json({ message: 'Reviews need a shared attended shift' });
  }
  const review = await Review.create({
    shift, reviewer: req.user.id, reviewee, rating, comment: comment || ''
  }).catch(() => null);
  if (!review) return res.status(409).json({ message: 'You already reviewed this person for this shift' });
  const target = await User.findById(reviewee);
  const all = await Review.find({ reviewee });
  target.ratingAvg = all.reduce((n, r) => n + r.rating, 0) / all.length;
  target.ratingCount = all.length;
  await target.save();
  res.status(201).json(review);
});

router.get('/user/:id', async (req, res) => {
  const reviews = await Review.find({ reviewee: req.params.id })
    .populate('reviewer', 'name')
    .populate('shift', 'startsAt')
    .sort({ createdAt: -1 });
  res.json(reviews);
});

module.exports = router;

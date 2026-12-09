const express = require('express');
const Site = require('../models/Site');
const Review = require('../models/Review');
const { auth } = require('../middleware/auth');
const router = express.Router();

async function recompute(siteId) {
  const reviews = await Review.find({ site: siteId });
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  await Site.updateOne({ _id: siteId }, { ratingAvg: Math.round(avg * 10) / 10, ratingCount: reviews.length });
}

// POST /api/reviews — one review per camper per site (duplicate = 409)
router.post('/', auth, async (req, res) => {
  const { siteId, rating, comment } = req.body || {};
  if (!siteId) return res.status(400).json({ message: 'Site is required' });
  const r = Number(rating);
  if (!r || r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be 1 to 5 stars' });
  const site = await Site.findById(siteId);
  if (!site) return res.status(404).json({ message: 'No campsite with that id' });
  try {
    const review = await Review.create({ site: siteId, user: req.user.id, rating: r, comment: (comment || '').slice(0, 500) });
    await recompute(siteId);
    res.status(201).json({ review });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already reviewed this campsite' });
    throw err;
  }
});

router.get('/site/:siteId', async (req, res) => {
  const reviews = await Review.find({ site: req.params.siteId }).populate('user', 'name').sort({ createdAt: -1 });
  res.json({ reviews });
});

module.exports = router;

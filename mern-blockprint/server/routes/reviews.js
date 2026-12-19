const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();

router.get('/session/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const reviews = await Review.find({ session: req.params.id }).populate('member', 'name').sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('member'), async (req, res, next) => {
  try {
    const { sessionId, rating, comment } = req.body || {};
    const value = Number(rating);
    if (!Number.isFinite(value) || value < 1 || value > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    if (!sessionId || !mongoose.isValidObjectId(sessionId)) return res.status(404).json({ message: 'Session not found' });
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    const booking = await Booking.findOne({ session: sessionId, member: req.user.id, status: { $ne: 'cancelled' } });
    if (!booking) return res.status(403).json({ message: 'Book a press bed before reviewing this session' });
    if (await Review.findOne({ session: sessionId, member: req.user.id })) {
      return res.status(409).json({ message: 'You have already reviewed this session' });
    }
    const review = await Review.create({ session: sessionId, member: req.user.id, rating: value, comment: comment || '' });
    // Recompute the printmaker rating across every session they lead.
    const theirSessions = await Session.find({ printmaker: session.printmaker }).select('_id');
    const all = await Review.find({ session: { $in: theirSessions.map((d) => d._id) } });
    const ratingAvg = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : 0;
    await User.updateOne({ _id: session.printmaker }, { ratingAvg, ratingCount: all.length });
    res.status(201).json({ review, printmakerRating: { ratingAvg, ratingCount: all.length } });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'You have already reviewed this session' });
    next(e);
  }
});
module.exports = router;

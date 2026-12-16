const express = require('express');
const mongoose = require('mongoose');
const Walk = require('../models/Walk');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore, HABITATS, DIFFICULTIES } = require('../lib/score');
const router = express.Router();

async function viewer(req) {
  if (!req.user) return null;
  const u = await User.findById(req.user.id).lean();
  return u || null;
}
function present(walk, viewerUser) {
  const d = walk.toObject ? walk.toObject() : walk;
  const guide = d.guide && typeof d.guide === 'object' ? d.guide : null;
  const { score, factors } = fitScore(d, guide, viewerUser);
  return {
    ...d, id: d._id, price: d.priceInr,
    guide: guide ? { id: guide._id, name: guide.name, city: guide.city, ratingAvg: guide.ratingAvg, ratingCount: guide.ratingCount } : d.guide,
    score, factors
  };
}
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { q, habitat, difficulty, maxPrice, minSpots, sort } = req.query;
    const filter = { status: 'active' };
    if (habitat) filter.habitat = habitat;
    if (difficulty) filter.difficulty = difficulty;
    if (maxPrice) filter.priceInr = { $lte: Number(maxPrice) };
    if (minSpots) filter.spotsLeft = { $gte: Number(minSpots) };
    if (q) {
      const re = { $regex: escapeRe(q), $options: 'i' };
      filter.$or = [{ title: re }, { location: re }, { speciesFocus: re }];
    }
    const walks = await Walk.find(filter).populate('guide').lean();
    const v = await viewer(req);
    const rows = walks.map((d) => present(d, v));
    if (sort === 'price') rows.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === 'start' || sort === 'date') rows.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    else if (sort === 'duration') rows.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else rows.sort((a, b) => b.score - a.score);
    res.json({ walks: rows, count: rows.length });
  } catch (e) { next(e); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Walk not found' });
    const walk = await Walk.findById(req.params.id).populate('guide').lean();
    if (!walk) return res.status(404).json({ message: 'Walk not found' });
    res.json({ walk: present(walk, await viewer(req)) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('guide', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    const spotsTotal = Number(b.spotsTotal);
    const durationMinutes = Number(b.durationMinutes);
    const priceInr = Number(b.priceInr ?? b.price);
    const tideHeightM = Number(b.tideHeightM);
    const startsAt = new Date(b.startsAt);
    const speciesFocus = Array.isArray(b.speciesFocus)
      ? b.speciesFocus.map((s) => String(s).trim()).filter(Boolean)
      : String(b.speciesFocus || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!b.title || !b.location) {
      return res.status(400).json({ message: 'Title and location are required' });
    }
    if (!HABITATS.includes(b.habitat)) return res.status(400).json({ message: `Habitat must be one of: ${HABITATS.join(', ')}` });
    if (b.difficulty && !DIFFICULTIES.includes(b.difficulty)) return res.status(400).json({ message: `Difficulty must be one of: ${DIFFICULTIES.join(', ')}` });
    if (!b.startsAt || Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) {
      return res.status(400).json({ message: 'Walk start time must be in the future' });
    }
    if (!Number.isInteger(spotsTotal) || spotsTotal < 1 || spotsTotal > 60) {
      return res.status(400).json({ message: 'Spots must be between 1 and 60' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 600) {
      return res.status(400).json({ message: 'Duration must be between 15 and 600 minutes' });
    }
    if (!Number.isFinite(tideHeightM) || tideHeightM < 0 || tideHeightM > 5) {
      return res.status(400).json({ message: 'Tide height must be between 0 and 5 metres' });
    }
    if (!Number.isFinite(priceInr) || priceInr < 0) return res.status(400).json({ message: 'Price cannot be negative' });
    const walk = await Walk.create({
      guide: req.user.id, title: b.title, location: b.location,
      habitat: b.habitat, difficulty: b.difficulty || 'gentle',
      description: b.description || '', durationMinutes, spotsTotal,
      spotsLeft: spotsTotal, priceInr, tideHeightM, speciesFocus, startsAt
    });
    const populated = await Walk.findById(walk._id).populate('guide').lean();
    const io = req.app.get('io');
    if (io) io.emit('walk:new', { title: walk.title, location: walk.location, habitat: walk.habitat });
    res.status(201).json({ walk: present(populated, await viewer(req)) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, requireRole('guide', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Walk not found' });
    const walk = await Walk.findById(req.params.id);
    if (!walk) return res.status(404).json({ message: 'Walk not found' });
    if (req.user.role !== 'admin' && String(walk.guide) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only the guide or an admin can cancel this walk' });
    }
    if (walk.status === 'cancelled') return res.status(409).json({ message: 'Walk is already cancelled' });
    walk.status = 'cancelled';
    await walk.save();
    const io = req.app.get('io');
    if (io) io.emit('walk:cancelled', { title: walk.title });
    res.json({ walk });
  } catch (e) { next(e); }
});
module.exports = router;

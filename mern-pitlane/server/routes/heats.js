const express = require('express');
const mongoose = require('mongoose');
const Heat = require('../models/Heat');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore, KART_CLASSES, DIFFICULTIES } = require('../lib/score');
const router = express.Router();

async function viewer(req) {
  if (!req.user) return null;
  const u = await User.findById(req.user.id).lean();
  return u || null;
}
function present(heat, viewerUser) {
  const d = heat.toObject ? heat.toObject() : heat;
  const marshal = d.marshal && typeof d.marshal === 'object' ? d.marshal : null;
  const { score, factors } = fitScore(d, marshal, viewerUser);
  return {
    ...d, id: d._id, price: d.priceInr,
    marshal: marshal ? { id: marshal._id, name: marshal.name, city: marshal.city, ratingAvg: marshal.ratingAvg, ratingCount: marshal.ratingCount } : d.marshal,
    score, factors
  };
}
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { q, kartClass, difficulty, maxPrice, minKarts, sort } = req.query;
    const filter = { status: 'active' };
    if (kartClass) filter.kartClass = kartClass;
    if (difficulty) filter.difficulty = difficulty;
    if (maxPrice) filter.priceInr = { $lte: Number(maxPrice) };
    if (minKarts) filter.kartsLeft = { $gte: Number(minKarts) };
    if (q) {
      const re = { $regex: escapeRe(q), $options: 'i' };
      filter.$or = [{ title: re }, { location: re }, { features: re }];
    }
    const heats = await Heat.find(filter).populate('marshal').lean();
    const v = await viewer(req);
    const rows = heats.map((d) => present(d, v));
    if (sort === 'price') rows.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === 'start' || sort === 'date') rows.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    else if (sort === 'duration') rows.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else rows.sort((a, b) => b.score - a.score);
    res.json({ heats: rows, count: rows.length });
  } catch (e) { next(e); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Heat not found' });
    const heat = await Heat.findById(req.params.id).populate('marshal').lean();
    if (!heat) return res.status(404).json({ message: 'Heat not found' });
    res.json({ heat: present(heat, await viewer(req)) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('marshal', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    const kartsTotal = Number(b.kartsTotal);
    const durationMinutes = Number(b.durationMinutes);
    const priceInr = Number(b.priceInr ?? b.price);
    const gripIndex = Number(b.gripIndex);
    const startsAt = new Date(b.startsAt);
    const features = Array.isArray(b.features)
      ? b.features.map((s) => String(s).trim()).filter(Boolean)
      : String(b.features || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!b.title || !b.location) {
      return res.status(400).json({ message: 'Title and location are required' });
    }
    if (!KART_CLASSES.includes(b.kartClass)) return res.status(400).json({ message: `Kart class must be one of: ${KART_CLASSES.join(', ')}` });
    if (b.difficulty && !DIFFICULTIES.includes(b.difficulty)) return res.status(400).json({ message: `Difficulty must be one of: ${DIFFICULTIES.join(', ')}` });
    if (!b.startsAt || Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) {
      return res.status(400).json({ message: 'Heat start time must be in the future' });
    }
    if (!Number.isInteger(kartsTotal) || kartsTotal < 1 || kartsTotal > 60) {
      return res.status(400).json({ message: 'Karts must be between 1 and 60' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 600) {
      return res.status(400).json({ message: 'Duration must be between 15 and 600 minutes' });
    }
    if (!Number.isFinite(gripIndex) || gripIndex < 0 || gripIndex > 100) {
      return res.status(400).json({ message: 'Grip index must be between 0 and 100' });
    }
    if (!Number.isFinite(priceInr) || priceInr < 0) return res.status(400).json({ message: 'Price cannot be negative' });
    const heat = await Heat.create({
      marshal: req.user.id, title: b.title, location: b.location,
      kartClass: b.kartClass, difficulty: b.difficulty || 'novice',
      description: b.description || '', durationMinutes, kartsTotal,
      kartsLeft: kartsTotal, priceInr, gripIndex, features, startsAt
    });
    const populated = await Heat.findById(heat._id).populate('marshal').lean();
    const io = req.app.get('io');
    if (io) io.emit('heat:new', { title: heat.title, location: heat.location, kartClass: heat.kartClass });
    res.status(201).json({ heat: present(populated, await viewer(req)) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, requireRole('marshal', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Heat not found' });
    const heat = await Heat.findById(req.params.id);
    if (!heat) return res.status(404).json({ message: 'Heat not found' });
    if (req.user.role !== 'admin' && String(heat.marshal) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only the marshal or an admin can cancel this heat' });
    }
    if (heat.status === 'cancelled') return res.status(409).json({ message: 'Heat is already cancelled' });
    heat.status = 'cancelled';
    await heat.save();
    const io = req.app.get('io');
    if (io) io.emit('heat:cancelled', { title: heat.title });
    res.json({ heat });
  } catch (e) { next(e); }
});
module.exports = router;

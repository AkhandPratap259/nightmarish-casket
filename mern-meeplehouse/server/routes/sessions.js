const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore, GENRES, DIFFICULTIES } = require('../lib/score');
const router = express.Router();

async function viewer(req) {
  if (!req.user) return null;
  const u = await User.findById(req.user.id).lean();
  return u || null;
}
function present(session, viewerUser) {
  const d = session.toObject ? session.toObject() : session;
  const host = d.host && typeof d.host === 'object' ? d.host : null;
  const { score, factors } = fitScore(d, host, viewerUser);
  return {
    ...d, id: d._id, price: d.priceInr,
    host: host ? { id: host._id, name: host.name, city: host.city, ratingAvg: host.ratingAvg, ratingCount: host.ratingCount } : d.host,
    score, factors
  };
}
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { q, genre, difficulty, maxPrice, minSeats, sort } = req.query;
    const filter = { status: 'active' };
    if (genre) filter.genre = genre;
    if (difficulty) filter.difficulty = difficulty;
    if (maxPrice) filter.priceInr = { $lte: Number(maxPrice) };
    if (minSeats) filter.seatsLeft = { $gte: Number(minSeats) };
    if (q) {
      const re = { $regex: escapeRe(q), $options: 'i' };
      filter.$or = [{ title: re }, { location: re }, { features: re }];
    }
    const sessions = await Session.find(filter).populate('host').lean();
    const v = await viewer(req);
    const rows = sessions.map((d) => present(d, v));
    if (sort === 'price') rows.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === 'start' || sort === 'date') rows.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    else if (sort === 'duration') rows.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else rows.sort((a, b) => b.score - a.score);
    res.json({ sessions: rows, count: rows.length });
  } catch (e) { next(e); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const session = await Session.findById(req.params.id).populate('host').lean();
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json({ session: present(session, await viewer(req)) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('host', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    const seatsTotal = Number(b.seatsTotal);
    const durationMinutes = Number(b.durationMinutes);
    const priceInr = Number(b.priceInr ?? b.price);
    const complexityIndex = Number(b.complexityIndex);
    const startsAt = new Date(b.startsAt);
    const features = Array.isArray(b.features)
      ? b.features.map((s) => String(s).trim()).filter(Boolean)
      : String(b.features || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!b.title || !b.location) {
      return res.status(400).json({ message: 'Title and location are required' });
    }
    if (!GENRES.includes(b.genre)) return res.status(400).json({ message: `Genre must be one of: ${GENRES.join(', ')}` });
    if (b.difficulty && !DIFFICULTIES.includes(b.difficulty)) return res.status(400).json({ message: `Difficulty must be one of: ${DIFFICULTIES.join(', ')}` });
    if (!b.startsAt || Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) {
      return res.status(400).json({ message: 'Session start time must be in the future' });
    }
    if (!Number.isInteger(seatsTotal) || seatsTotal < 1 || seatsTotal > 60) {
      return res.status(400).json({ message: 'Seats must be between 1 and 60' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 600) {
      return res.status(400).json({ message: 'Duration must be between 15 and 600 minutes' });
    }
    if (!Number.isFinite(complexityIndex) || complexityIndex < 0 || complexityIndex > 100) {
      return res.status(400).json({ message: 'Complexity index must be between 0 and 100' });
    }
    if (!Number.isFinite(priceInr) || priceInr < 0) return res.status(400).json({ message: 'Price cannot be negative' });
    const session = await Session.create({
      host: req.user.id, title: b.title, location: b.location,
      genre: b.genre, difficulty: b.difficulty || 'casual',
      description: b.description || '', durationMinutes, seatsTotal,
      seatsLeft: seatsTotal, priceInr, complexityIndex, features, startsAt
    });
    const populated = await Session.findById(session._id).populate('host').lean();
    const io = req.app.get('io');
    if (io) io.emit('session:new', { title: session.title, location: session.location, genre: session.genre });
    res.status(201).json({ session: present(populated, await viewer(req)) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, requireRole('host', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (req.user.role !== 'admin' && String(session.host) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only the host or an admin can cancel this session' });
    }
    if (session.status === 'cancelled') return res.status(409).json({ message: 'Session is already cancelled' });
    session.status = 'cancelled';
    await session.save();
    const io = req.app.get('io');
    if (io) io.emit('session:cancelled', { title: session.title });
    res.json({ session });
  } catch (e) { next(e); }
});
module.exports = router;

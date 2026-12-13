const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

async function viewerOf(req) {
  if (!req.user) return null;
  return User.findById(req.user.id).lean();
}
function shape(s, viewer) {
  const host = s.host && s.host.name ? s.host : null;
  const { score, factors } = fitScore(s, host, viewer);
  return {
    id: s._id, title: s.title, technique: s.technique, description: s.description,
    city: s.city, level: s.level, palette: s.palette || [],
    stationsTotal: s.stationsTotal, stationsLeft: s.stationsLeft,
    priceInr: s.priceInr, startsAt: s.startsAt, durationMins: s.durationMins, status: s.status,
    host: host ? { id: host._id, name: host.name, city: host.city, ratingAvg: host.ratingAvg, ratingCount: host.ratingCount } : null,
    score, factors
  };
}
const exact = (v) => new RegExp(`^${String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

router.get('/', optionalAuth, async (req, res) => {
  const { technique, city, level, maxPrice, minStations, sort } = req.query;
  const q = { status: 'open' };
  if (technique) q.technique = exact(technique);
  if (city) q.city = exact(city);
  if (level) q.level = exact(level);
  if (maxPrice !== undefined && maxPrice !== '') q.priceInr = { $lte: Number(maxPrice) };
  if (minStations !== undefined && minStations !== '') q.stationsLeft = { $gte: Number(minStations) };
  const [rows, viewer] = await Promise.all([
    Session.find(q).populate('host', 'name city ratingAvg ratingCount').lean(),
    viewerOf(req)
  ]);
  let out = rows.map((s) => shape(s, viewer));
  if (sort === 'price') out.sort((a, b) => a.priceInr - b.priceInr);
  else if (sort === 'soonest') out.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  else out.sort((a, b) => b.score - a.score);
  res.json({ sessions: out, count: out.length });
});

router.get('/:id', optionalAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
  const s = await Session.findById(req.params.id).populate('host', 'name city ratingAvg ratingCount').lean();
  if (!s) return res.status(404).json({ message: 'Session not found' });
  res.json({ session: shape(s, await viewerOf(req)) });
});

router.post('/', auth, requireRole('host', 'admin'), async (req, res) => {
  const { title, technique, description, city, level, palette, stationsTotal, priceInr, startsAt, durationMins } = req.body || {};
  if (!title || !technique || !city) return res.status(400).json({ message: 'Title, technique and city are required' });
  const stations = Number(stationsTotal);
  if (!Number.isInteger(stations) || stations < 1 || stations > 24) return res.status(400).json({ message: 'Stations must be a whole number between 1 and 24' });
  const price = Number(priceInr);
  if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Price must be zero or more' });
  const starts = new Date(startsAt);
  if (Number.isNaN(starts.getTime())) return res.status(400).json({ message: 'A valid start date and time is required' });
  if (starts <= new Date()) return res.status(400).json({ message: 'Start time must be in the future' });
  const cleanLevel = ['Beginner', 'Intermediate', 'Advanced', 'All levels'].includes(level) ? level : 'All levels';
  const mins = Number(durationMins);
  const s = await Session.create({
    host: req.user.id, title: String(title).trim(), technique: String(technique).trim(),
    description: String(description || '').trim(), city: String(city).trim(), level: cleanLevel,
    palette: Array.isArray(palette) ? palette.map(String).map((c) => c.trim()).filter(Boolean).slice(0, 6) : [],
    stationsTotal: stations, stationsLeft: stations, priceInr: price, startsAt: starts,
    durationMins: Number.isFinite(mins) ? Math.min(480, Math.max(30, mins)) : 120
  });
  const full = await Session.findById(s._id).populate('host', 'name city ratingAvg ratingCount').lean();
  const io = req.app.get('io');
  if (io) io.to('prisma').emit('session:new', { title: s.title, technique: s.technique });
  res.status(201).json({ session: shape(full, await viewerOf(req)) });
});

router.patch('/:id/cancel', auth, requireRole('host', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
  const s = await Session.findById(req.params.id);
  if (!s) return res.status(404).json({ message: 'Session not found' });
  if (req.user.role !== 'admin' && String(s.host) !== String(req.user.id)) return res.status(403).json({ message: 'Only the instructor can cancel this session' });
  if (s.status === 'cancelled') return res.status(409).json({ message: 'This session is already cancelled' });
  s.status = 'cancelled';
  await s.save();
  res.json({ ok: true, status: s.status });
});

module.exports = router;

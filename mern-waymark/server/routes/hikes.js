const express = require('express');
const mongoose = require('mongoose');
const Hike = require('../models/Hike');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

async function viewerOf(req) {
  if (!req.user) return null;
  return User.findById(req.user.id).lean();
}
function shape(h, viewer) {
  const host = h.host && h.host.name ? h.host : null;
  const { score, factors } = fitScore(h, host, viewer);
  return {
    id: h._id, title: h.title, terrain: h.terrain, description: h.description,
    city: h.city, difficulty: h.difficulty, distanceKm: h.distanceKm, elevationGainM: h.elevationGainM,
    spotsTotal: h.spotsTotal, spotsLeft: h.spotsLeft,
    priceInr: h.priceInr, startsAt: h.startsAt, durationMins: h.durationMins, status: h.status,
    host: host ? { id: host._id, name: host.name, city: host.city, ratingAvg: host.ratingAvg, ratingCount: host.ratingCount } : null,
    score, factors
  };
}
const exact = (v) => new RegExp(`^${String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

router.get('/', optionalAuth, async (req, res) => {
  const { terrain, city, difficulty, maxPrice, minSpots, sort } = req.query;
  const q = { status: 'open' };
  if (terrain) q.terrain = exact(terrain);
  if (city) q.city = exact(city);
  if (difficulty) q.difficulty = exact(difficulty);
  if (maxPrice !== undefined && maxPrice !== '') q.priceInr = { $lte: Number(maxPrice) };
  if (minSpots !== undefined && minSpots !== '') q.spotsLeft = { $gte: Number(minSpots) };
  const [rows, viewer] = await Promise.all([
    Hike.find(q).populate('host', 'name city ratingAvg ratingCount').lean(),
    viewerOf(req)
  ]);
  let out = rows.map((h) => shape(h, viewer));
  if (sort === 'price') out.sort((a, b) => a.priceInr - b.priceInr);
  else if (sort === 'soonest') out.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  else out.sort((a, b) => b.score - a.score);
  res.json({ hikes: out, count: out.length });
});

router.get('/:id', optionalAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Hike not found' });
  const h = await Hike.findById(req.params.id).populate('host', 'name city ratingAvg ratingCount').lean();
  if (!h) return res.status(404).json({ message: 'Hike not found' });
  res.json({ hike: shape(h, await viewerOf(req)) });
});

router.post('/', auth, requireRole('host', 'admin'), async (req, res) => {
  const { title, terrain, description, city, difficulty, distanceKm, elevationGainM, spotsTotal, priceInr, startsAt, durationMins } = req.body || {};
  if (!title || !terrain || !city) return res.status(400).json({ message: 'Title, terrain and city are required' });
  const spots = Number(spotsTotal);
  if (!Number.isInteger(spots) || spots < 1 || spots > 40) return res.status(400).json({ message: 'Spots must be a whole number between 1 and 40' });
  const distance = Number(distanceKm);
  if (!Number.isFinite(distance) || distance < 0.5 || distance > 80) return res.status(400).json({ message: 'Distance must be between 0.5 and 80 km' });
  const gain = Number(elevationGainM);
  if (!Number.isFinite(gain) || gain < 0 || gain > 4000) return res.status(400).json({ message: 'Elevation gain must be between 0 and 4000 m' });
  const price = Number(priceInr);
  if (!Number.isFinite(price) || price < 0) return res.status(400).json({ message: 'Price must be zero or more' });
  const starts = new Date(startsAt);
  if (Number.isNaN(starts.getTime())) return res.status(400).json({ message: 'A valid start date and time is required' });
  if (starts <= new Date()) return res.status(400).json({ message: 'Start time must be in the future' });
  const cleanDifficulty = ['Beginner', 'Intermediate', 'Advanced', 'All levels'].includes(difficulty) ? difficulty : 'All levels';
  const mins = Number(durationMins);
  const h = await Hike.create({
    host: req.user.id, title: String(title).trim(), terrain: String(terrain).trim(),
    description: String(description || '').trim(), city: String(city).trim(), difficulty: cleanDifficulty,
    distanceKm: distance, elevationGainM: gain,
    spotsTotal: spots, spotsLeft: spots, priceInr: price, startsAt: starts,
    durationMins: Number.isFinite(mins) ? Math.min(720, Math.max(30, mins)) : 240
  });
  const full = await Hike.findById(h._id).populate('host', 'name city ratingAvg ratingCount').lean();
  const io = req.app.get('io');
  if (io) io.to('waymark').emit('hike:new', { title: h.title, terrain: h.terrain });
  res.status(201).json({ hike: shape(full, await viewerOf(req)) });
});

router.patch('/:id/cancel', auth, requireRole('host', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Hike not found' });
  const h = await Hike.findById(req.params.id);
  if (!h) return res.status(404).json({ message: 'Hike not found' });
  if (req.user.role !== 'admin' && String(h.host) !== String(req.user.id)) return res.status(403).json({ message: 'Only the guide can cancel this hike' });
  if (h.status === 'cancelled') return res.status(409).json({ message: 'This hike is already cancelled' });
  h.status = 'cancelled';
  await h.save();
  res.json({ ok: true, status: h.status });
});

module.exports = router;

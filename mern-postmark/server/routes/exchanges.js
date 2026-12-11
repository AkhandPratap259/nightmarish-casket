const express = require('express');
const mongoose = require('mongoose');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { matchScore } = require('../lib/score');
const router = express.Router();

async function viewerOf(req) {
  if (!req.user) return null;
  return User.findById(req.user.id).lean();
}
function shape(ex, viewer) {
  const host = ex.host && ex.host.name ? ex.host : null;
  const { score, factors } = matchScore(ex, host, viewer);
  return {
    id: ex._id, title: ex.title, theme: ex.theme, description: ex.description,
    region: ex.region, language: ex.language, slotsTotal: ex.slotsTotal, slotsLeft: ex.slotsLeft,
    postageInr: ex.postageInr, closesAt: ex.closesAt, status: ex.status,
    host: host ? { id: host._id, name: host.name, city: host.city, ratingAvg: host.ratingAvg, ratingCount: host.ratingCount } : null,
    score, factors
  };
}

router.get('/', optionalAuth, async (req, res) => {
  const { theme, region, language, maxPostage, minSlots, sort } = req.query;
  const q = { status: 'open' };
  if (theme) q.theme = new RegExp(`^${String(theme).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (region) q.region = new RegExp(`^${String(region).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (language) q.language = new RegExp(`^${String(language).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (maxPostage !== undefined && maxPostage !== '') q.postageInr = { $lte: Number(maxPostage) };
  if (minSlots !== undefined && minSlots !== '') q.slotsLeft = { $gte: Number(minSlots) };
  const [rows, viewer] = await Promise.all([
    Exchange.find(q).populate('host', 'name city ratingAvg ratingCount').lean(),
    viewerOf(req)
  ]);
  let out = rows.map((ex) => shape(ex, viewer));
  if (sort === 'postage') out.sort((a, b) => a.postageInr - b.postageInr);
  else if (sort === 'closing') out.sort((a, b) => new Date(a.closesAt) - new Date(b.closesAt));
  else out.sort((a, b) => b.score - a.score);
  res.json({ exchanges: out, count: out.length });
});

router.get('/:id', optionalAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Exchange not found' });
  const ex = await Exchange.findById(req.params.id).populate('host', 'name city ratingAvg ratingCount').lean();
  if (!ex) return res.status(404).json({ message: 'Exchange not found' });
  res.json({ exchange: shape(ex, await viewerOf(req)) });
});

router.post('/', auth, requireRole('host', 'admin'), async (req, res) => {
  const { title, theme, description, region, language, slotsTotal, postageInr, closesAt } = req.body || {};
  if (!title || !theme || !region || !language) return res.status(400).json({ message: 'Title, theme, region and language are required' });
  const slots = Number(slotsTotal);
  if (!Number.isInteger(slots) || slots < 1 || slots > 50) return res.status(400).json({ message: 'Slots must be a whole number between 1 and 50' });
  const postage = Number(postageInr);
  if (!Number.isFinite(postage) || postage < 0) return res.status(400).json({ message: 'Postage must be zero or more' });
  const closes = new Date(closesAt);
  if (Number.isNaN(closes.getTime())) return res.status(400).json({ message: 'A valid closing date is required' });
  if (closes <= new Date()) return res.status(400).json({ message: 'Closing date must be in the future' });
  const ex = await Exchange.create({
    host: req.user.id, title: String(title).trim(), theme: String(theme).trim(),
    description: String(description || '').trim(), region: String(region).trim(), language: String(language).trim(),
    slotsTotal: slots, slotsLeft: slots, postageInr: postage, closesAt: closes
  });
  const full = await Exchange.findById(ex._id).populate('host', 'name city ratingAvg ratingCount').lean();
  const io = req.app.get('io');
  if (io) io.to('postmark').emit('exchange:new', { title: ex.title, theme: ex.theme });
  res.status(201).json({ exchange: shape(full, await viewerOf(req)) });
});

router.patch('/:id/cancel', auth, requireRole('host', 'admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Exchange not found' });
  const ex = await Exchange.findById(req.params.id);
  if (!ex) return res.status(404).json({ message: 'Exchange not found' });
  if (req.user.role !== 'admin' && String(ex.host) !== String(req.user.id)) return res.status(403).json({ message: 'Only the host can cancel this exchange' });
  if (ex.status === 'cancelled') return res.status(409).json({ message: 'This exchange is already cancelled' });
  ex.status = 'cancelled';
  await ex.save();
  res.json({ ok: true, status: ex.status });
});

module.exports = router;

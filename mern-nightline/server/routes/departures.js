const express = require('express');
const mongoose = require('mongoose');
const Departure = require('../models/Departure');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore, BERTH_TYPES, COACH_TYPES } = require('../lib/score');
const router = express.Router();

async function viewer(req) {
  if (!req.user) return null;
  const u = await User.findById(req.user.id).lean();
  return u || null;
}
function present(departure, viewerUser) {
  const d = departure.toObject ? departure.toObject() : departure;
  const conductor = d.conductor && typeof d.conductor === 'object' ? d.conductor : null;
  const { score, factors } = fitScore(d, conductor, viewerUser);
  return {
    ...d, id: d._id,
    conductor: conductor ? { id: conductor._id, name: conductor.name, city: conductor.city, ratingAvg: conductor.ratingAvg, ratingCount: conductor.ratingCount } : d.conductor,
    score, factors
  };
}
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { q, from, to, coach, maxPrice, minBerths, sort } = req.query;
    const filter = { status: 'active' };
    if (from) filter.fromCity = from;
    if (to) filter.toCity = to;
    if (coach) filter.coachType = coach;
    if (maxPrice) filter.priceInr = { $lte: Number(maxPrice) };
    if (minBerths) filter.berthsLeft = { $gte: Number(minBerths) };
    if (q) {
      const re = { $regex: escapeRe(q), $options: 'i' };
      filter.$or = [{ title: re }, { trainName: re }, { fromCity: re }, { toCity: re }];
    }
    const departures = await Departure.find(filter).populate('conductor').lean();
    const v = await viewer(req);
    const rows = departures.map((d) => present(d, v));
    if (sort === 'price') rows.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === 'departure' || sort === 'date') rows.sort((a, b) => new Date(a.departsAt) - new Date(b.departsAt));
    else if (sort === 'duration') rows.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else rows.sort((a, b) => b.score - a.score);
    res.json({ departures: rows, count: rows.length });
  } catch (e) { next(e); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Departure not found' });
    const departure = await Departure.findById(req.params.id).populate('conductor').lean();
    if (!departure) return res.status(404).json({ message: 'Departure not found' });
    res.json({ departure: present(departure, await viewer(req)) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('conductor', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    const berthsTotal = Number(b.berthsTotal);
    const durationMinutes = Number(b.durationMinutes);
    const priceInr = Number(b.priceInr);
    const departsAt = new Date(b.departsAt);
    const berthTypes = Array.isArray(b.berthTypes) ? b.berthTypes.filter((t) => BERTH_TYPES.includes(t)) : [];
    if (!b.title || !b.trainName || !b.fromCity || !b.toCity) {
      return res.status(400).json({ message: 'Title, train name, from city and to city are required' });
    }
    if (!COACH_TYPES.includes(b.coachType)) return res.status(400).json({ message: `Coach type must be one of: ${COACH_TYPES.join(', ')}` });
    if (!berthTypes.length) return res.status(400).json({ message: 'Offer at least one berth type' });
    if (!b.departsAt || Number.isNaN(departsAt.getTime()) || departsAt <= new Date()) {
      return res.status(400).json({ message: 'Departure time must be in the future' });
    }
    if (!Number.isInteger(berthsTotal) || berthsTotal < 1 || berthsTotal > 200) {
      return res.status(400).json({ message: 'Berths must be between 1 and 200' });
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 60 || durationMinutes > 2400) {
      return res.status(400).json({ message: 'Duration must be between 60 and 2400 minutes' });
    }
    if (!Number.isFinite(priceInr) || priceInr < 0) return res.status(400).json({ message: 'Price cannot be negative' });
    const departure = await Departure.create({
      conductor: req.user.id, title: b.title, trainName: b.trainName,
      fromCity: b.fromCity, toCity: b.toCity, coachType: b.coachType, berthTypes,
      description: b.description || '', durationMinutes, berthsTotal,
      berthsLeft: berthsTotal, priceInr, departsAt
    });
    const populated = await Departure.findById(departure._id).populate('conductor').lean();
    const io = req.app.get('io');
    if (io) io.emit('departure:new', { title: departure.title, fromCity: departure.fromCity, toCity: departure.toCity });
    res.status(201).json({ departure: present(populated, await viewer(req)) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, requireRole('conductor', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Departure not found' });
    const departure = await Departure.findById(req.params.id);
    if (!departure) return res.status(404).json({ message: 'Departure not found' });
    if (req.user.role !== 'admin' && String(departure.conductor) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only the conductor or an admin can cancel this departure' });
    }
    if (departure.status === 'cancelled') return res.status(409).json({ message: 'Departure is already cancelled' });
    departure.status = 'cancelled';
    await departure.save();
    const io = req.app.get('io');
    if (io) io.emit('departure:cancelled', { title: departure.title });
    res.json({ departure });
  } catch (e) { next(e); }
});
module.exports = router;

const express = require('express');
const mongoose = require('mongoose');
const Session = require('../models/Session');
const User = require('../models/User');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const { fitScore } = require('../lib/score');
const router = express.Router();

async function viewer(req) {
  if (!req.user) return null;
  const u = await User.findById(req.user.id).lean();
  return u || null;
}
function present(session, viewerUser) {
  const s = session.toObject ? session.toObject() : session;
  const instructor = s.instructor && typeof s.instructor === 'object' ? s.instructor : null;
  const { score, factors } = fitScore(s, instructor, viewerUser);
  return {
    ...s, id: s._id,
    instructor: instructor ? { id: instructor._id, name: instructor.name, city: instructor.city, ratingAvg: instructor.ratingAvg, ratingCount: instructor.ratingCount } : s.instructor,
    score, factors
  };
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { script, city, level, maxPrice, minSeats, sort, q } = req.query;
    const filter = { status: 'active' };
    if (script) filter.script = script;
    if (city) filter.city = city;
    if (level) filter.level = level;
    if (maxPrice) filter.priceInr = { $lte: Number(maxPrice) };
    if (minSeats) filter.seatsLeft = { $gte: Number(minSeats) };
    if (q) filter.title = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const sessions = await Session.find(filter).populate('instructor').lean();
    const v = await viewer(req);
    let rows = sessions.map((s) => present(s, v));
    if (sort === 'price') rows.sort((a, b) => a.priceInr - b.priceInr);
    else if (sort === 'date') rows.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    else if (sort === 'duration') rows.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else rows.sort((a, b) => b.score - a.score);
    res.json({ sessions: rows, count: rows.length });
  } catch (e) { next(e); }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const session = await Session.findById(req.params.id).populate('instructor').lean();
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json({ session: present(session, await viewer(req)) });
  } catch (e) { next(e); }
});

router.post('/', auth, requireRole('host', 'admin'), async (req, res, next) => {
  try {
    const b = req.body || {};
    const seatsTotal = Number(b.seatsTotal);
    const durationMinutes = Number(b.durationMinutes);
    const priceInr = Number(b.priceInr);
    const startsAt = new Date(b.startsAt);
    if (!b.title || !b.script || !b.city) return res.status(400).json({ message: 'Title, script and city are required' });
    if (!b.startsAt || Number.isNaN(startsAt.getTime()) || startsAt <= new Date()) return res.status(400).json({ message: 'Start time must be in the future' });
    if (!Number.isInteger(seatsTotal) || seatsTotal < 1 || seatsTotal > 60) return res.status(400).json({ message: 'Seats must be between 1 and 60' });
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 480) return res.status(400).json({ message: 'Duration must be between 15 and 480 minutes' });
    if (!Number.isFinite(priceInr) || priceInr < 0) return res.status(400).json({ message: 'Price cannot be negative' });
    const session = await Session.create({
      instructor: req.user.id, title: b.title, script: b.script, city: b.city,
      venue: b.venue || '', description: b.description || '',
      level: ['Beginner', 'Intermediate', 'Advanced', 'All levels'].includes(b.level) ? b.level : 'All levels',
      durationMinutes, seatsTotal, seatsLeft: seatsTotal, priceInr, startsAt,
      materials: b.materials || 'Brush, ink and washi paper provided'
    });
    const populated = await Session.findById(session._id).populate('instructor').lean();
    const io = req.app.get('io');
    if (io) io.emit('session:new', { title: session.title, script: session.script, city: session.city });
    res.status(201).json({ session: present(populated, await viewer(req)) });
  } catch (e) { next(e); }
});

router.patch('/:id/cancel', auth, requireRole('host', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (req.user.role !== 'admin' && String(session.instructor) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Only the instructor or an admin can cancel this session' });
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

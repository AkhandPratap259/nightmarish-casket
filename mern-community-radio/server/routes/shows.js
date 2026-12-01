const express = require('express');
const Show = require('../models/Show');
const Station = require('../models/Station');
const { auth, requireRole } = require('../middleware/auth');
const { findClash, DAY_NAMES } = require('../lib/onair');

const router = express.Router();

function io(req) { return req.app.get('io'); }

// Weekly schedule for a station, grouped by weekday, sorted by start time.
router.get('/station/:stationId', async (req, res) => {
  const shows = await Show.find({ station: req.params.stationId }).sort({ dayOfWeek: 1, startMin: 1 });
  const days = DAY_NAMES.map((name, i) => ({
    dayOfWeek: i, name,
    shows: shows.filter((s) => s.dayOfWeek === i)
  }));
  res.json(days);
});

router.get('/:id', async (req, res) => {
  const show = await Show.findById(req.params.id).populate('station', 'name callSign frequency');
  if (!show) return res.status(404).json({ message: 'Show not found' });
  res.json(show);
});

// Managers and presenters can schedule a show. A clashing slot is a 409
// that names the show already holding the slot.
router.post('/', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const { station, title, dayOfWeek, startMin, endMin, genre, description } = req.body || {};
  if (!station || !title || dayOfWeek === undefined || startMin === undefined || endMin === undefined || !genre) {
    return res.status(400).json({ message: 'Station, title, weekday, start, end and genre are required' });
  }
  if (dayOfWeek < 0 || dayOfWeek > 6 || startMin < 0 || startMin > 1439 || endMin < 0 || endMin > 1439) {
    return res.status(400).json({ message: 'Weekday must be 0–6 and times must be 0–1439 minutes' });
  }
  if (startMin === endMin) {
    return res.status(400).json({ message: 'A show needs a start and end time that are not the same' });
  }
  const st = await Station.findById(station);
  if (!st) return res.status(404).json({ message: 'Station not found' });
  const existing = await Show.find({ station, dayOfWeek });
  const clash = findClash(existing, dayOfWeek, startMin, endMin);
  if (clash) {
    return res.status(409).json({
      message: `That slot clashes with “${clash.title}” (${clash.presenterName}) on ${DAY_NAMES[dayOfWeek]}, ${clash.slotLabel()}`
    });
  }
  const show = await Show.create({
    station, title: title.trim(), presenter: req.user.id, presenterName: req.user.name,
    dayOfWeek, startMin, endMin, genre: genre.trim(), description: (description || '').trim()
  });
  io(req).emit('schedule-changed', { station: String(station), showId: String(show._id) });
  res.status(201).json(show);
});

router.patch('/:id', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const show = await Show.findById(req.params.id);
  if (!show) return res.status(404).json({ message: 'Show not found' });
  if (req.user.role === 'presenter' && String(show.presenter) !== req.user.id) {
    return res.status(403).json({ message: 'Only the show’s presenter or a manager can change it' });
  }
  const dayOfWeek = req.body.dayOfWeek !== undefined ? req.body.dayOfWeek : show.dayOfWeek;
  const startMin = req.body.startMin !== undefined ? req.body.startMin : show.startMin;
  const endMin = req.body.endMin !== undefined ? req.body.endMin : show.endMin;
  if (startMin === endMin) return res.status(400).json({ message: 'A show needs a start and end time that are not the same' });
  const existing = await Show.find({ station: show.station, dayOfWeek });
  const clash = findClash(existing, dayOfWeek, startMin, endMin, show._id);
  if (clash) {
    return res.status(409).json({
      message: `That slot clashes with “${clash.title}” (${clash.presenterName}) on ${DAY_NAMES[dayOfWeek]}, ${clash.slotLabel()}`
    });
  }
  for (const f of ['title', 'dayOfWeek', 'startMin', 'endMin', 'genre', 'description', 'live']) {
    if (req.body[f] !== undefined) show[f] = req.body[f];
  }
  await show.save();
  io(req).emit('schedule-changed', { station: String(show.station), showId: String(show._id) });
  res.json(show);
});

router.delete('/:id', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const show = await Show.findById(req.params.id);
  if (!show) return res.status(404).json({ message: 'Show not found' });
  if (req.user.role === 'presenter' && String(show.presenter) !== req.user.id) {
    return res.status(403).json({ message: 'Only the show’s presenter or a manager can remove it' });
  }
  await show.deleteOne();
  io(req).emit('schedule-changed', { station: String(show.station), showId: String(show._id) });
  res.json({ message: 'Show removed from the schedule' });
});

module.exports = router;

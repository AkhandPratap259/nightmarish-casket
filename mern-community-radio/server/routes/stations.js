const express = require('express');
const Station = require('../models/Station');
const Show = require('../models/Show');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Public list, with a live count of weekly shows per station.
router.get('/', async (req, res) => {
  const stations = await Station.find().sort({ name: 1 }).populate('owner', 'name');
  const counts = await Show.aggregate([
    { $group: { _id: '$station', shows: { $sum: 1 } } }
  ]);
  const byStation = Object.fromEntries(counts.map((c) => [String(c._id), c.shows]));
  res.json(stations.map((s) => ({
    ...s.toObject(),
    weeklyShows: byStation[String(s._id)] || 0
  })));
});

router.get('/:id', async (req, res) => {
  const station = await Station.findById(req.params.id).populate('owner', 'name');
  if (!station) return res.status(404).json({ message: 'Station not found' });
  res.json(station);
});

// Only a manager can launch a station.
router.post('/', auth, requireRole('manager'), async (req, res) => {
  const { name, callSign, frequency, city, tagline, format, colour } = req.body || {};
  if (!name || !callSign || !frequency || !city) {
    return res.status(400).json({ message: 'Name, call sign, frequency and city are required' });
  }
  const station = await Station.create({
    name: name.trim(), callSign: callSign.trim().toUpperCase(),
    frequency: frequency.trim(), city: city.trim(),
    tagline: (tagline || '').trim(), format: format || 'Mixed',
    colour: colour || '#33ff66', owner: req.user.id
  });
  res.status(201).json(station);
});

router.patch('/:id', auth, requireRole('manager'), async (req, res) => {
  const station = await Station.findById(req.params.id);
  if (!station) return res.status(404).json({ message: 'Station not found' });
  const fields = ['name', 'frequency', 'city', 'tagline', 'format', 'colour', 'onAir'];
  for (const f of fields) if (req.body[f] !== undefined) station[f] = req.body[f];
  await station.save();
  res.json(station);
});

router.delete('/:id', auth, requireRole('manager'), async (req, res) => {
  const station = await Station.findById(req.params.id);
  if (!station) return res.status(404).json({ message: 'Station not found' });
  await Show.deleteMany({ station: station._id });
  const Request = require('../models/Request');
  const Episode = require('../models/Episode');
  await Request.deleteMany({ station: station._id });
  await Episode.deleteMany({ station: station._id });
  await station.deleteOne();
  res.json({ message: 'Station and its schedule, requests and episodes were deleted' });
});

module.exports = router;

const express = require('express');
const Episode = require('../models/Episode');
const Show = require('../models/Show');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/station/:stationId', async (req, res) => {
  const episodes = await Episode.find({ station: req.params.stationId })
    .sort({ airedAt: -1 }).limit(50);
  res.json(episodes);
});

// Presenters log what actually went out after a show airs.
router.post('/', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const { show, airedAt, durationMin, notes, playedRequests, listenerCount } = req.body || {};
  if (!show || !airedAt || !durationMin) {
    return res.status(400).json({ message: 'Show, air date and duration are required' });
  }
  const s = await Show.findById(show);
  if (!s) return res.status(404).json({ message: 'Show not found' });
  if (req.user.role === 'presenter' && String(s.presenter) !== req.user.id) {
    return res.status(403).json({ message: 'Only the show’s presenter or a manager can log its episode' });
  }
  const episode = await Episode.create({
    station: s.station, show: s._id, showTitle: s.title, presenterName: s.presenterName,
    airedAt: new Date(airedAt), durationMin, notes: (notes || '').trim(),
    playedRequests: Array.isArray(playedRequests) ? playedRequests : [],
    listenerCount: listenerCount === '' || listenerCount === undefined ? null : Number(listenerCount)
  });
  res.status(201).json(episode);
});

module.exports = router;

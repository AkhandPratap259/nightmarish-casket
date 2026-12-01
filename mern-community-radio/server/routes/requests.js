const express = require('express');
const Request = require('../models/Request');
const Show = require('../models/Show');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

function io(req) { return req.app.get('io'); }

// The live request queue for a station: queued requests ordered by votes
// (most-voted first), then by age. Played and declined sit below.
router.get('/station/:stationId', async (req, res) => {
  const all = await Request.find({ station: req.params.stationId }).sort({ createdAt: 1 });
  const queued = all.filter((r) => r.status === 'queued')
    .sort((a, b) => (b.votes.length - a.votes.length) || (a.createdAt - b.createdAt));
  const played = all.filter((r) => r.status !== 'queued').sort((a, b) => b.updatedAt - a.updatedAt);
  res.json({ queued, played });
});

// Any signed-in listener can request a song. The same title + artist on
// the same station within 24 hours is a duplicate (409).
router.post('/', auth, async (req, res) => {
  const { station, show, title, artist, genre, dedication } = req.body || {};
  if (!station || !title || !artist) {
    return res.status(400).json({ message: 'Station, song title and artist are required' });
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const dup = await Request.findOne({
    station,
    title: new RegExp(`^${title.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    artist: new RegExp(`^${artist.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    createdAt: { $gte: since }
  });
  if (dup) {
    return res.status(409).json({ message: `“${dup.title}” by ${dup.artist} was already requested in the last 24 hours — vote for it instead` });
  }
  const request = await Request.create({
    station, show: show || null, title: title.trim(), artist: artist.trim(),
    genre: (genre || 'Mixed').trim(), dedication: (dedication || '').trim(),
    requestedBy: req.user.id, requesterName: req.user.name
  });
  io(req).emit('request-changed', { station: String(station) });
  res.status(201).json(request);
});

// Vote toggle: one vote per listener per request.
router.post('/:id/vote', auth, async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.status !== 'queued') return res.status(409).json({ message: 'That request is no longer in the queue' });
  const idx = request.votes.findIndex((v) => String(v) === req.user.id);
  if (idx >= 0) request.votes.splice(idx, 1);
  else request.votes.push(req.user.id);
  await request.save();
  io(req).emit('request-changed', { station: String(request.station) });
  res.json(request);
});

// Presenters and managers move a request through the queue.
router.patch('/:id', auth, requireRole('manager', 'presenter'), async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const { status } = req.body || {};
  if (!['queued', 'played', 'declined'].includes(status)) {
    return res.status(400).json({ message: 'Status must be queued, played or declined' });
  }
  if (request.status !== 'queued' && status === 'queued') {
    return res.status(409).json({ message: 'A finished request cannot go back in the queue' });
  }
  request.status = status;
  if (status === 'played') request.playedAt = new Date();
  await request.save();
  io(req).emit('request-changed', { station: String(request.station) });
  res.json(request);
});

module.exports = router;

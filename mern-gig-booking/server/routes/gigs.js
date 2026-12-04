const express = require('express');
const Gig = require('../models/Gig');
const Venue = require('../models/Venue');
const Application = require('../models/Application');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

function serialise(g) {
  const o = g.toObject ? g.toObject() : g;
  o.id = o._id;
  return o;
}

// List gigs. Filters: genre, city, status, date (YYYY-MM-DD), venue.
router.get('/', async (req, res) => {
  const { genre, city, status, date, venue } = req.query;
  const filter = {};
  if (genre) filter.genre = genre;
  if (city) filter.city = city;
  if (status) filter.status = status;
  if (venue) filter.venue = venue;
  if (date) {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(`${date}T23:59:59`);
    filter.date = { $gte: start, $lte: end };
  }
  const gigs = await Gig.find(filter)
    .populate('venue', 'name city capacity stage')
    .populate('bookedMusician', 'name actName')
    .sort({ date: 1, startMin: 1 })
    .lean();
  res.json(gigs.map((g) => ({ ...g, id: g._id, slotMinutes: g.endMin - g.startMin })));
});

router.get('/:id', async (req, res) => {
  const gig = await Gig.findById(req.params.id)
    .populate('venue')
    .populate('bookedMusician', 'name actName genres ratingAvg');
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  res.json({ ...serialise(gig), slotMinutes: gig.slotMinutes() });
});

// Post a gig slot. Only a venue account that owns the venue may post.
router.post('/', auth, requireRole('venue', 'admin'), async (req, res) => {
  const { title, venueId, date, startMin, endMin, genre, feeOffered, capacity, city, stage, description } = req.body || {};
  if (!title || !venueId || !date || startMin === undefined || endMin === undefined || !genre || feeOffered === undefined) {
    return res.status(400).json({ message: 'Title, venue, date, times, genre and fee are required' });
  }
  if (Number(endMin) <= Number(startMin)) {
    return res.status(400).json({ message: 'End time must be after start time' });
  }
  const venue = await Venue.findById(venueId);
  if (!venue) return res.status(404).json({ message: 'Venue not found' });
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'You can only post gigs for venues you own' });
  }
  const gig = await Gig.create({
    title: title.trim(),
    venue: venue._id,
    postedBy: req.user.id,
    date: new Date(date),
    startMin: Number(startMin),
    endMin: Number(endMin),
    genre,
    feeOffered: Number(feeOffered),
    capacity: Number(capacity) || venue.capacity,
    city: city || venue.city,
    stage: stage || venue.stage,
    description: description || ''
  });
  req.app.get('io').to('gigdeck').emit('gig-created', { gigId: gig._id, title: gig.title });
  res.status(201).json({ ...serialise(gig), slotMinutes: gig.slotMinutes() });
});

// Cancel a gig (venue owner or admin). Cancelling a booked gig frees the
// accepted application too, so the slot can be re-booked.
router.post('/:id/cancel', auth, requireRole('venue', 'admin'), async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  const venue = await Venue.findById(gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'You can only cancel your own gigs' });
  }
  if (gig.status === 'cancelled') return res.status(409).json({ message: 'Gig is already cancelled' });
  await Application.updateMany(
    { gig: gig._id, status: 'accepted' },
    { $set: { status: 'cancelled' } }
  );
  gig.status = 'cancelled';
  gig.bookedMusician = null;
  await gig.save();
  req.app.get('io').to('gigdeck').emit('gig-updated', { gigId: gig._id, status: 'cancelled' });
  res.json({ ...serialise(gig), slotMinutes: gig.slotMinutes() });
});

// Reopen a cancelled gig.
router.post('/:id/reopen', auth, requireRole('venue', 'admin'), async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  const venue = await Venue.findById(gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'You can only reopen your own gigs' });
  }
  if (gig.status !== 'cancelled') return res.status(409).json({ message: 'Only a cancelled gig can be reopened' });
  gig.status = 'open';
  await gig.save();
  res.json({ ...serialise(gig), slotMinutes: gig.slotMinutes() });
});

// Venues owned by the signed-in venue account.
router.get('/mine/venues', auth, requireRole('venue', 'admin'), async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { owner: req.user.id };
  const venues = await Venue.find(filter).sort({ name: 1 }).lean();
  res.json(venues.map((v) => ({ ...v, id: v._id })));
});

router.post('/mine/venues', auth, requireRole('venue', 'admin'), async (req, res) => {
  const { name, city, address, capacity, stage, description, genres } = req.body || {};
  if (!name || !city || !capacity) {
    return res.status(400).json({ message: 'Venue name, city and capacity are required' });
  }
  const venue = await Venue.create({
    name: name.trim(), owner: req.user.id, city, address: address || '',
    capacity: Number(capacity), stage: stage || 'Main Stage',
    description: description || '', genres: Array.isArray(genres) ? genres : []
  });
  res.status(201).json({ ...serialise(venue) });
});

module.exports = router;

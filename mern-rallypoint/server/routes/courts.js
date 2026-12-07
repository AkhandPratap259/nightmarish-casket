const express = require('express');
const Court = require('../models/Court');
const Booking = require('../models/Booking');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
const SPORTS = ['football5', 'basketball', 'badminton', 'tennis', 'cricket'];
router.get('/', async (req, res) => {
  const q = {};
  if (SPORTS.includes(req.query.sport)) q.sport = req.query.sport;
  if (req.query.venue) q.venue = new RegExp(req.query.venue, 'i');
  if (req.query.indoor === 'true') q.indoor = true;
  if (req.query.indoor === 'false') q.indoor = false;
  const courts = await Court.find(q).sort({ sport: 1, pricePerHour: 1 });
  res.json(courts);
});
router.get('/:id', async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) return res.status(404).json({ message: 'Court not found' });
  res.json(court);
});
// Booked hours for one date, so the slot grid can mark taken slots.
router.get('/:id/slots', async (req, res) => {
  const { date } = req.query;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ message: 'A date (YYYY-MM-DD) is required' });
  const court = await Court.findById(req.params.id);
  if (!court) return res.status(404).json({ message: 'Court not found' });
  const booked = await Booking.find({ court: court._id, date, status: 'confirmed' }).select('startHour user');
  res.json({ date, bookedHours: booked.map((b) => b.startHour), booked: booked.map((b) => ({ startHour: b.startHour, user: b.user })) });
});
router.post('/', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const { name, venue, sport, surface, pricePerHour, capacity, indoor, area, description, tags } = req.body || {};
  if (!name || !venue || !SPORTS.includes(sport)) return res.status(400).json({ message: 'Name, venue and a valid sport are required' });
  if (pricePerHour === undefined || Number(pricePerHour) < 0) return res.status(400).json({ message: 'A price per hour of ₹0 or more is required' });
  const court = await Court.create({ name: name.trim(), venue: venue.trim(), sport, surface: surface || '', pricePerHour: Number(pricePerHour), capacity: Math.max(2, Number(capacity) || 10), indoor: !!indoor, area: area || '', description: description || '', tags: Array.isArray(tags) ? tags : [], createdBy: req.user.id });
  req.app.get('io').to('rallypoint').emit('court:created', { id: court._id, name: court.name, sport: court.sport });
  res.status(201).json(court);
});
router.patch('/:id', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) return res.status(404).json({ message: 'Court not found' });
  const { name, venue, surface, pricePerHour, capacity, indoor, area, description, tags } = req.body || {};
  if (name !== undefined) court.name = name.trim();
  if (venue !== undefined) court.venue = venue.trim();
  if (surface !== undefined) court.surface = surface;
  if (pricePerHour !== undefined) court.pricePerHour = Math.max(0, Number(pricePerHour));
  if (capacity !== undefined) court.capacity = Math.max(2, Number(capacity));
  if (indoor !== undefined) court.indoor = !!indoor;
  if (area !== undefined) court.area = area;
  if (description !== undefined) court.description = description;
  if (tags !== undefined) court.tags = Array.isArray(tags) ? tags : court.tags;
  await court.save();
  res.json(court);
});
module.exports = router;

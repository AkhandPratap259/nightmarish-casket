const express = require('express');
const Booking = require('../models/Booking');
const Court = require('../models/Court');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
function todayStr() { return new Date().toISOString().slice(0, 10); }
router.get('/', auth, async (req, res) => {
  const q = {};
  if (req.query.scope === 'mine') q.user = req.user.id;
  else if (req.user.role === 'admin' || req.user.role === 'organiser') { /* organisers/admins see all */ }
  else q.user = req.user.id;
  if (req.query.court) q.court = req.query.court;
  if (req.query.date) q.date = req.query.date;
  if (req.query.status) q.status = req.query.status;
  const bookings = await Booking.find(q).populate('court', 'name venue sport pricePerHour').populate('user', 'name email').sort({ date: 1, startHour: 1 });
  res.json(bookings);
});
router.post('/', auth, async (req, res) => {
  const { court: courtId, date, startHour, players, notes } = req.body || {};
  if (!courtId || !date || startHour === undefined) return res.status(400).json({ message: 'Court, date and start hour are required' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ message: 'Date must be YYYY-MM-DD' });
  const hour = Number(startHour);
  if (!Number.isInteger(hour) || hour < 7 || hour > 21) return res.status(400).json({ message: 'Start hour must be between 07:00 and 21:00' });
  if (date < todayStr()) return res.status(400).json({ message: 'That date is in the past' });
  const court = await Court.findById(courtId);
  if (!court) return res.status(404).json({ message: 'Court not found' });
  const count = Math.max(1, Number(players) || 1);
  if (count > court.capacity) return res.status(400).json({ message: `This court takes at most ${court.capacity} players` });
  // The partial unique index (court, date, startHour, status confirmed) is
  // the atomic claim: two concurrent requests for the same slot cannot
  // both insert — the loser gets a duplicate-key error, turned into a 409.
  try {
    const booking = await Booking.create({ court: court._id, user: req.user.id, date, startHour: hour, players: count, price: court.pricePerHour, status: 'confirmed', notes: notes || '' });
    const full = await Booking.findById(booking._id).populate('court', 'name venue sport pricePerHour').populate('user', 'name email');
    req.app.get('io').to('rallypoint').emit('booking:created', { id: full._id, court: court.name, date, startHour: hour });
    res.status(201).json(full);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: `That slot is taken — ${court.name} on ${date} at ${String(hour).padStart(2, '0')}:00 is already booked` });
    throw err;
  }
});
router.patch('/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (String(booking.user) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the booker or an admin can cancel this' });
  if (booking.status !== 'confirmed') return res.status(409).json({ message: `This booking is already ${booking.status}` });
  booking.status = 'cancelled';
  await booking.save();
  req.app.get('io').to('rallypoint').emit('booking:cancelled', { id: booking._id });
  res.json(booking);
});
router.patch('/:id/complete', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  if (booking.status !== 'confirmed') return res.status(409).json({ message: `This booking is already ${booking.status}` });
  booking.status = 'completed';
  await booking.save();
  res.json(booking);
});
module.exports = router;

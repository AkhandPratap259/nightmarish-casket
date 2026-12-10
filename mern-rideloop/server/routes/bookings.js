const express = require('express');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const { auth, requireRole } = require('../middleware/auth');
const { isoDay } = require('../lib/ride');
const router = express.Router();

const STATUS_FLOW = { booked: 'confirmed', confirmed: 'completed' };

function canSee(booking, user) {
  return booking.user._id.toString() === user.id || user.role === 'admin';
}

// GET /api/bookings — mine; drivers see bookings on their rides; admins see all
router.get('/', auth, async (req, res) => {
  let filter = { user: req.user.id };
  if (req.user.role === 'admin') filter = {};
  if (req.user.role === 'driver') {
    const mine = await Ride.find({ driver: req.user.id }, '_id');
    filter = { ride: { $in: mine.map((r) => r._id) } };
  }
  const bookings = await Booking.find(filter)
    .populate('ride', 'origin destination date departureTime pricePerSeat vehicle')
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  res.json({ bookings });
});

// POST /api/bookings — atomic seat claim.
// The claim is a single findOneAndUpdate: it only succeeds when the ride
// still has at least the requested seats left, so two concurrent requests
// for the last seat cannot both win — the loser gets 409.
router.post('/', auth, async (req, res) => {
  const { rideId, seats, pickupPoint } = req.body || {};
  if (!rideId) return res.status(400).json({ message: 'Ride is required' });
  const seatCount = Math.max(1, Math.min(8, Number(seats) || 1));
  const ride = await Ride.findById(rideId);
  if (!ride) return res.status(404).json({ message: 'No ride with that id' });
  if (ride.status !== 'open') return res.status(409).json({ message: 'That ride is no longer open' });
  if (ride.driver.toString() === req.user.id) return res.status(409).json({ message: 'You cannot book a seat on your own ride' });

  const claimed = await Ride.findOneAndUpdate(
    { _id: ride._id, seatsLeft: { $gte: seatCount }, status: 'open' },
    { $inc: { seatsLeft: -seatCount } },
    { new: true }
  );
  if (!claimed) return res.status(409).json({ message: `Only ${ride.seatsLeft} seat${ride.seatsLeft === 1 ? '' : 's'} left on that ride` });
  const total = ride.pricePerSeat * seatCount;
  let booking;
  try {
    booking = await Booking.create({
      ride: ride._id, user: req.user.id, seats: seatCount,
      pickupPoint: String(pickupPoint || '').trim(), total, status: 'booked'
    });
  } catch (err) {
    await Ride.updateOne({ _id: ride._id }, { $inc: { seatsLeft: seatCount } });
    throw err;
  }
  const io = req.app.get('io');
  if (io) io.to('rideloop').emit('booking', { origin: ride.origin, destination: ride.destination, seats: seatCount, date: isoDay(ride.date) });
  res.status(201).json({ booking });
});

// PATCH /api/bookings/:id/cancel — frees the seats (restores seatsLeft)
router.patch('/:id/cancel', auth, async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('ride', 'driver origin destination').populate('user', 'name');
  if (!booking) return res.status(404).json({ message: 'No booking with that id' });
  const isDriver = booking.ride.driver && booking.ride.driver.toString() === req.user.id;
  if (!canSee(booking, req.user) && !isDriver) return res.status(403).json({ message: 'That booking is not yours' });
  if (booking.status === 'cancelled') return res.status(409).json({ message: 'That booking is already cancelled' });
  if (booking.status === 'completed') return res.status(409).json({ message: 'A completed ride cannot be cancelled' });
  booking.status = 'cancelled';
  await booking.save();
  await Ride.updateOne({ _id: booking.ride._id }, { $inc: { seatsLeft: booking.seats } });
  const io = req.app.get('io');
  if (io) io.to('rideloop').emit('booking-cancelled', { origin: booking.ride.origin, destination: booking.ride.destination });
  res.json({ booking });
});

// PATCH /api/bookings/:id/advance — the ride's driver or an admin moves it on
router.patch('/:id/advance', auth, requireRole('driver', 'admin'), async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('ride', 'driver origin destination');
  if (!booking) return res.status(404).json({ message: 'No booking with that id' });
  const isDriver = booking.ride.driver && booking.ride.driver.toString() === req.user.id;
  if (req.user.role !== 'admin' && !isDriver) return res.status(403).json({ message: 'Only the ride driver can move this booking on' });
  const next = STATUS_FLOW[booking.status];
  if (!next) return res.status(409).json({ message: `A ${booking.status} booking cannot move on` });
  booking.status = next;
  await booking.save();
  const io = req.app.get('io');
  if (io) io.to('rideloop').emit('booking-advanced', { origin: booking.ride.origin, destination: booking.ride.destination, status: next });
  res.json({ booking });
});

module.exports = router;

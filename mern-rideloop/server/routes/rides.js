const express = require('express');
const Ride = require('../models/Ride');
const Review = require('../models/Review');
const { auth, requireRole } = require('../middleware/auth');
const { rideScore, isoDay } = require('../lib/ride');
const router = express.Router();

async function medianPrice() {
  const prices = (await Ride.find({}, 'pricePerSeat').lean()).map((r) => r.pricePerSeat).sort((a, b) => a - b);
  if (!prices.length) return 0;
  const mid = Math.floor(prices.length / 2);
  return prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
}

function withScore(ride, median) {
  const obj = ride.toObject ? ride.toObject() : ride;
  return { ...obj, rideScore: rideScore(obj, median) };
}

// GET /api/rides — filters: from, to, date, maxPrice, minSeats, sort
router.get('/', async (req, res) => {
  const { from, to, date, maxPrice, minSeats, sort } = req.query;
  const filter = { status: 'open' };
  if (from) filter.origin = new RegExp(from, 'i');
  if (to) filter.$or = [{ destination: new RegExp(to, 'i') }, { stops: new RegExp(to, 'i') }];
  if (date) {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    filter.date = { $gte: start, $lt: end };
  }
  if (maxPrice) filter.pricePerSeat = { $lte: Number(maxPrice) };
  if (minSeats) filter.seatsLeft = { $gte: Number(minSeats) };
  const rides = await Ride.find(filter).populate('driver', 'name homeBase').sort({ date: 1, departureTime: 1 });
  const median = await medianPrice();
  let out = rides.map((r) => withScore(r, median));
  if (sort === 'score') out.sort((a, b) => b.rideScore.score - a.rideScore.score);
  else if (sort === 'price-asc') out.sort((a, b) => a.pricePerSeat - b.pricePerSeat);
  else if (sort === 'price-desc') out.sort((a, b) => b.pricePerSeat - a.pricePerSeat);
  else if (sort === 'earliest') out.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
  res.json({ rides: out, medianPrice: Math.round(median) });
});

// GET /api/rides/:id — detail with reviews and live seat count
router.get('/:id', async (req, res) => {
  const ride = await Ride.findById(req.params.id).populate('driver', 'name email homeBase');
  if (!ride) return res.status(404).json({ message: 'No ride with that id' });
  const median = await medianPrice();
  const reviews = await Review.find({ ride: ride._id }).populate('user', 'name').sort({ createdAt: -1 });
  res.json({ ride: withScore(ride, median), reviews });
});

// POST /api/rides — drivers and admins only; drivers own what they offer
router.post('/', auth, requireRole('driver', 'admin'), async (req, res) => {
  const { origin, destination, stops, date, departureTime, seatsTotal, pricePerSeat, vehicle, distanceKm, co2PerSeatKg, recurring, description } = req.body || {};
  if (!origin || !destination || !date || !departureTime) {
    return res.status(400).json({ message: 'Origin, destination, date and departure time are required' });
  }
  if (!/^\d{2}:\d{2}$/.test(String(departureTime))) return res.status(400).json({ message: 'Departure time must be HH:MM' });
  const day = new Date(`${date}T00:00:00`);
  if (Number.isNaN(day.getTime())) return res.status(400).json({ message: 'Use a YYYY-MM-DD date' });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (day < today) return res.status(400).json({ message: 'Ride date cannot be in the past' });
  const total = Number(seatsTotal);
  if (!total || total < 1 || total > 8) return res.status(400).json({ message: 'Seats must be between 1 and 8' });
  if (Number(pricePerSeat) < 0) return res.status(400).json({ message: 'Price cannot be negative' });
  const ride = await Ride.create({
    driver: req.user.id, origin: String(origin).trim(), destination: String(destination).trim(),
    stops: Array.isArray(stops) ? stops.map((s) => String(s).trim()).filter(Boolean) : [],
    date: day, departureTime: String(departureTime),
    seatsTotal: total, seatsLeft: total,
    pricePerSeat: Number(pricePerSeat) || 0,
    vehicle: String(vehicle || 'Car').trim(),
    distanceKm: Number(distanceKm) || 0,
    co2PerSeatKg: Number(co2PerSeatKg) || 0,
    recurring: String(recurring || 'One-off').trim(),
    description: description || ''
  });
  const io = req.app.get('io');
  if (io) io.to('rideloop').emit('ride-added', { origin: ride.origin, destination: ride.destination, departureTime: ride.departureTime });
  res.status(201).json({ ride });
});

// PATCH /api/rides/:id/cancel — the driver or an admin cancels the ride
router.patch('/:id/cancel', auth, requireRole('driver', 'admin'), async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'No ride with that id' });
  if (req.user.role !== 'admin' && ride.driver.toString() !== req.user.id) {
    return res.status(403).json({ message: 'Only the driver can cancel this ride' });
  }
  if (ride.status === 'cancelled') return res.status(409).json({ message: 'That ride is already cancelled' });
  ride.status = 'cancelled';
  await ride.save();
  const io = req.app.get('io');
  if (io) io.to('rideloop').emit('ride-cancelled', { origin: ride.origin, destination: ride.destination });
  res.json({ ride });
});

module.exports = router;

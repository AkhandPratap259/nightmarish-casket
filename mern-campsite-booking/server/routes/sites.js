const express = require('express');
const Site = require('../models/Site');
const Review = require('../models/Review');
const { auth, requireRole } = require('../middleware/auth');
const { moonPhase, skyScore, addDays, isoDay } = require('../lib/sky');
const router = express.Router();

async function medianPrice() {
  const prices = (await Site.find({}, 'pricePerNight').lean()).map((s) => s.pricePerNight).sort((a, b) => a - b);
  if (!prices.length) return 0;
  const mid = Math.floor(prices.length / 2);
  return prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
}

function withScore(site, median, moon) {
  const obj = site.toObject ? site.toObject() : site;
  return { ...obj, moonTonight: moon, sky: skyScore(obj, moon.illumination, median) };
}

// GET /api/sites — filters: q (name/location), state, maxPrice, maxBortle, sort
router.get('/', async (req, res) => {
  const { q, state, maxPrice, maxBortle, sort } = req.query;
  const filter = {};
  if (state) filter.state = state;
  if (maxPrice) filter.pricePerNight = { $lte: Number(maxPrice) };
  if (maxBortle) filter.bortle = { $lte: Number(maxBortle) };
  if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { location: new RegExp(q, 'i') }];
  let sites = await Site.find(filter).populate('host', 'name').sort({ createdAt: 1 });
  const median = await medianPrice();
  const moon = moonPhase();
  let out = sites.map((s) => withScore(s, median, moon));
  if (sort === 'score') out.sort((a, b) => b.sky.score - a.sky.score);
  else if (sort === 'price-asc') out.sort((a, b) => a.pricePerNight - b.pricePerNight);
  else if (sort === 'price-desc') out.sort((a, b) => b.pricePerNight - a.pricePerNight);
  else if (sort === 'darkest') out.sort((a, b) => a.bortle - b.bortle);
  res.json({ sites: out, medianPrice: Math.round(median), moonTonight: moon });
});

// GET /api/sites/:id — detail with reviews and next-14-days availability
router.get('/:id', async (req, res) => {
  const site = await Site.findById(req.params.id).populate('host', 'name email');
  if (!site) return res.status(404).json({ message: 'No campsite with that id' });
  const median = await medianPrice();
  const moon = moonPhase();
  const reviews = await Review.find({ site: site._id }).populate('user', 'name').sort({ createdAt: -1 });
  const days = [];
  const today = new Date();
  for (let i = 0; i < 14; i += 1) {
    const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const to = addDays(from, 1);
    days.push({ date: isoDay(from), free: site.freePitches(from, to) });
  }
  res.json({ site: withScore(site, median, moon), reviews, availability: days });
});

// POST /api/sites — hosts and admins only; hosts own what they create
router.post('/', auth, requireRole('host', 'admin'), async (req, res) => {
  const { name, location, state, elevationM, bortle, distanceFromCityKm, pricePerNight, pitches, amenities, description, latitude, longitude } = req.body || {};
  if (!name || !location || !state) return res.status(400).json({ message: 'Name, location and state are required' });
  if (bortle !== undefined && (bortle < 1 || bortle > 9)) return res.status(400).json({ message: 'Bortle must be between 1 and 9' });
  if (pricePerNight !== undefined && pricePerNight < 0) return res.status(400).json({ message: 'Price cannot be negative' });
  if (pitches !== undefined && (pitches < 1 || pitches > 40)) return res.status(400).json({ message: 'Pitches must be between 1 and 40' });
  const site = await Site.create({
    name: String(name).trim(), location: String(location).trim(), state: String(state).trim(),
    elevationM: Number(elevationM) || 0, bortle: Number(bortle) || 5,
    distanceFromCityKm: Number(distanceFromCityKm) || 0,
    pricePerNight: Number(pricePerNight) || 0, pitches: Number(pitches) || 2,
    amenities: Array.isArray(amenities) ? amenities.map(String) : [],
    description: description || '', latitude: Number(latitude) || 0, longitude: Number(longitude) || 0,
    host: req.user.id, createdBy: req.user.id
  });
  const io = req.app.get('io');
  if (io) io.to('starcamp').emit('site-added', { name: site.name, location: site.location });
  res.status(201).json({ site });
});

// GET /api/sites/:id/availability?from=YYYY-MM-DD&nights=N
router.get('/:id/availability', async (req, res) => {
  const site = await Site.findById(req.params.id);
  if (!site) return res.status(404).json({ message: 'No campsite with that id' });
  const from = new Date(`${req.query.from || isoDay(new Date())}T00:00:00`);
  const nights = Math.max(1, Math.min(14, Number(req.query.nights) || 1));
  if (Number.isNaN(from.getTime())) return res.status(400).json({ message: 'Use a YYYY-MM-DD date' });
  const to = addDays(from, nights);
  res.json({ site: site._id, from: isoDay(from), to: isoDay(to), nights, freePitches: site.freePitches(from, to), pitches: site.pitches });
});

module.exports = router;

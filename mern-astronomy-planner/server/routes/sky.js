const express = require('express');
const CelestialObject = require('../models/CelestialObject');
const { moonInfo, visibilityScore } = require('../utils/astro');
const router = express.Router();

router.get('/moon', (req, res) => {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  if (Number.isNaN(date.getTime())) return res.status(400).json({ message: 'Invalid date' });
  res.json(moonInfo(date));
});
router.get('/visibility', async (req, res) => {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  if (Number.isNaN(date.getTime())) return res.status(400).json({ message: 'Invalid date' });
  const lat = req.query.lat !== undefined ? parseFloat(req.query.lat) : undefined;
  const objects = await CelestialObject.find().sort({ magnitude: 1 });
  const moon = moonInfo(date);
  const results = objects.map((o) => ({ object: o, ...visibilityScore(o, date, lat) })).sort((a, b) => b.score - a.score);
  res.json({ date: date.toISOString().slice(0, 10), latitude: lat ?? null, moonIllumination: moon.illumination, moonPhaseName: moon.phaseName, results });
});
module.exports = router;

const express = require('express');
const Farm = require('../models/Farm');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
router.get('/', async (req, res) => {
  const farms = await Farm.find({}).populate('owner', 'name email').sort({ distanceKm: 1 });
  res.json(farms);
});
router.get('/:id', async (req, res) => {
  const farm = await Farm.findById(req.params.id).populate('owner', 'name email');
  if (!farm) return res.status(404).json({ message: 'Farm not found' });
  res.json(farm);
});
router.post('/', auth, requireRole('farmer', 'admin'), async (req, res) => {
  const { name, area, distanceKm, farming, description } = req.body || {};
  if (!name || !area || distanceKm === undefined) return res.status(400).json({ message: 'Name, area and distance are required' });
  const km = Number(distanceKm);
  if (!Number.isFinite(km) || km < 0) return res.status(400).json({ message: 'Distance must be 0 or more kilometres' });
  const farm = await Farm.create({
    name: name.trim(), area: area.trim(), distanceKm: km,
    farming: ['organic', 'natural', 'conventional'].includes(farming) ? farming : 'natural',
    description: description || '', owner: req.user.id
  });
  res.status(201).json(farm);
});
module.exports = router;

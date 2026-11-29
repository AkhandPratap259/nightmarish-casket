const express = require('express');
const { Shelter, Pet, Application } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const shelters = await Shelter.find().sort({ name: 1 });
  const withCounts = await Promise.all(shelters.map(async (s) => {
    const pets = await Pet.countDocuments({ shelter: s._id, status: 'available' });
    return { ...s.toObject(), availablePets: pets };
  }));
  return res.json(withCounts);
});

router.get('/:id', async (req, res) => {
  const shelter = await Shelter.findById(req.params.id);
  if (!shelter) return res.status(404).json({ message: 'Shelter not found' });
  return res.json(shelter);
});

router.post('/', auth, requireRole('admin', 'shelter'), async (req, res) => {
  const { name, city } = req.body || {};
  if (!name || !city) return res.status(400).json({ message: 'Name and city are required' });
  const shelter = await Shelter.create({ ...req.body, createdBy: req.user.id });
  return res.status(201).json(shelter);
});

// Shelter dashboard analytics, computed from real data:
// adoption rate, average days to adoption, capacity by species, and the
// pipeline funnel. Shelter staff see their own shelter; admins any shelter.
router.get('/:id/analytics', auth, async (req, res) => {
  const shelter = await Shelter.findById(req.params.id);
  if (!shelter) return res.status(404).json({ message: 'Shelter not found' });
  const own = req.user.role === 'shelter' && req.user.shelter && String(req.user.shelter) === String(shelter._id);
  if (!own && req.user.role !== 'admin') return res.status(403).json({ message: 'Not your shelter' });

  const pets = await Pet.find({ shelter: shelter._id });
  const totalPets = pets.length;
  const adoptedPets = pets.filter((p) => p.status === 'adopted');
  const availablePets = pets.filter((p) => p.status === 'available').length;
  const pendingPets = pets.filter((p) => p.status === 'pending').length;
  const fosteredPets = pets.filter((p) => p.status === 'fostered').length;
  const adoptionRate = totalPets ? Math.round((adoptedPets.length / totalPets) * 100) : 0;

  const days = adoptedPets
    .filter((p) => p.adoptedAt && p.listedAt)
    .map((p) => (new Date(p.adoptedAt) - new Date(p.listedAt)) / 86400000);
  const avgDaysToAdoption = days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : null;

  const bySpecies = {};
  pets.forEach((p) => {
    bySpecies[p.species] = bySpecies[p.species] || { total: 0, adopted: 0, available: 0 };
    bySpecies[p.species].total += 1;
    if (p.status === 'adopted') bySpecies[p.species].adopted += 1;
    if (p.status === 'available') bySpecies[p.species].available += 1;
  });
  const capacityBySpecies = Object.entries(bySpecies).map(([species, v]) => ({ species, ...v }));

  const funnel = {};
  const apps = await Application.find({ shelter: shelter._id });
  apps.forEach((a) => { funnel[a.status] = (funnel[a.status] || 0) + 1; });

  return res.json({
    shelter: { id: shelter._id, name: shelter.name, city: shelter.city, capacity: shelter.capacity },
    totalPets, adoptedCount: adoptedPets.length, availablePets, pendingPets, fosteredPets,
    adoptionRate, avgDaysToAdoption,
    capacityUsedPct: shelter.capacity ? Math.round((totalPets / shelter.capacity) * 100) : 0,
    capacityBySpecies,
    funnel,
    totalApplications: apps.length
  });
});

module.exports = router;

const express = require('express');
const { Pet, Shelter } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Public list with filters: species, size, age (puppy/young/adult/senior),
// temperament, goodWithKids, goodWithCats, goodWithDogs, shelter, search, status
router.get('/', async (req, res) => {
  const { species, size, age, temperament, goodWithKids, goodWithCats, goodWithDogs, shelter, search, status } = req.query;
  const q = {};
  if (species) q.species = species;
  if (size) q.size = size;
  if (shelter) q.shelter = shelter;
  q.status = status || 'available';
  if (goodWithKids === 'true') q.goodWithKids = true;
  if (goodWithCats === 'true') q.goodWithCats = true;
  if (goodWithDogs === 'true') q.goodWithDogs = true;
  if (temperament) q.temperament = temperament;
  if (age) {
    const bands = { puppy: [0, 11], young: [12, 35], adult: [36, 95], senior: [96, 9999] };
    if (bands[age]) q.ageMonths = { $gte: bands[age][0], $lte: bands[age][1] };
  }
  if (search) q.name = { $regex: search, $options: 'i' };
  const pets = await Pet.find(q).populate('shelter', 'name city').sort({ listedAt: -1 });
  return res.json(pets);
});

router.get('/:id', async (req, res) => {
  const pet = await Pet.findById(req.params.id).populate('shelter');
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  return res.json(pet);
});

// Shelter staff (or admin) create a pet listing for their own shelter.
router.post('/', auth, requireRole('shelter', 'admin'), async (req, res) => {
  const { shelter, ...rest } = req.body || {};
  if (!shelter) return res.status(400).json({ message: 'Shelter is required' });
  if (req.user.role === 'shelter' && req.user.shelter && String(req.user.shelter) !== String(shelter)) {
    return res.status(403).json({ message: 'You can only list pets for your own shelter' });
  }
  const found = await Shelter.findById(shelter);
  if (!found) return res.status(400).json({ message: 'Shelter not found' });
  try {
    const pet = await Pet.create({ ...rest, shelter });
    return res.status(201).json(pet);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:id', auth, requireRole('shelter', 'admin'), async (req, res) => {
  const pet = await Pet.findById(req.params.id);
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  if (req.user.role === 'shelter' && req.user.shelter && String(pet.shelter) !== String(req.user.shelter)) {
    return res.status(403).json({ message: 'You can only edit pets from your own shelter' });
  }
  const updatable = ['name', 'species', 'breed', 'ageMonths', 'size', 'sex', 'energy', 'experienceNeeded', 'temperament', 'goodWithKids', 'goodWithCats', 'goodWithDogs', 'needsGarden', 'description', 'medical', 'status'];
  updatable.forEach((k) => { if (req.body[k] !== undefined) pet[k] = req.body[k]; });
  await pet.save();
  return res.json(pet);
});

router.delete('/:id', auth, requireRole('shelter', 'admin'), async (req, res) => {
  const pet = await Pet.findById(req.params.id);
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  if (req.user.role === 'shelter' && req.user.shelter && String(pet.shelter) !== String(req.user.shelter)) {
    return res.status(403).json({ message: 'You can only remove pets from your own shelter' });
  }
  await pet.deleteOne();
  return res.json({ message: 'Pet listing removed' });
});

module.exports = router;

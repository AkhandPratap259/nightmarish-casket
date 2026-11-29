const express = require('express');
const { FosterRequest, Pet } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/', auth, requireRole('adopter'), async (req, res) => {
  const { petId, startDate, endDate, message } = req.body || {};
  if (!petId || !startDate || !endDate) return res.status(400).json({ message: 'Pet, start date and end date are required' });
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return res.status(400).json({ message: 'End date must be after the start date' });
  }
  const pet = await Pet.findById(petId);
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  if (pet.status === 'adopted') return res.status(400).json({ message: 'This pet has already been adopted' });
  // No overlapping approved foster window for the same pet.
  const clash = await FosterRequest.findOne({
    pet: petId, status: 'approved',
    startDate: { $lte: end }, endDate: { $gte: start }
  });
  if (clash) return res.status(409).json({ message: 'This pet already has an approved foster stay overlapping those dates' });
  const fr = await FosterRequest.create({ adopter: req.user.id, pet: petId, shelter: pet.shelter, startDate: start, endDate: end, message: message || '' });
  return res.status(201).json(fr);
});

router.get('/', auth, async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.user.role === 'adopter') q.adopter = req.user.id;
  else if (req.user.role === 'shelter') {
    if (!req.user.shelter) return res.json([]);
    q.shelter = req.user.shelter;
  }
  const list = await FosterRequest.find(q)
    .populate('pet', 'name species breed size')
    .populate('adopter', 'name email')
    .populate('shelter', 'name city')
    .sort({ startDate: 1 });
  return res.json(list);
});

// Shelter staff approve or reject a foster request.
router.post('/:id/decision', auth, requireRole('shelter', 'admin'), async (req, res) => {
  const { decision } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ message: 'Decision must be approved or rejected' });
  const fr = await FosterRequest.findById(req.params.id);
  if (!fr) return res.status(404).json({ message: 'Foster request not found' });
  if (req.user.role === 'shelter' && req.user.shelter && String(fr.shelter) !== String(req.user.shelter)) {
    return res.status(403).json({ message: 'This request belongs to another shelter' });
  }
  if (fr.status !== 'pending') return res.status(400).json({ message: `Request is already ${fr.status}` });
  fr.status = decision;
  await fr.save();
  if (decision === 'approved') await Pet.findByIdAndUpdate(fr.pet, { status: 'fostered' });
  return res.json(fr);
});

router.post('/:id/complete', auth, requireRole('shelter', 'admin'), async (req, res) => {
  const fr = await FosterRequest.findById(req.params.id);
  if (!fr) return res.status(404).json({ message: 'Foster request not found' });
  if (fr.status !== 'approved') return res.status(400).json({ message: 'Only an approved foster stay can be completed' });
  fr.status = 'completed';
  await fr.save();
  const pet = await Pet.findById(fr.pet);
  if (pet && pet.status === 'fostered') await Pet.findByIdAndUpdate(pet._id, { status: 'available' });
  return res.json(fr);
});

module.exports = router;

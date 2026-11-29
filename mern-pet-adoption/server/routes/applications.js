const express = require('express');
const { Application, Pet, MatchProfile } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');
const { scorePet } = require('../utils/match');

const router = express.Router();

// Legal transitions. A transition not listed here is rejected server-side.
const TRANSITIONS = {
  submitted: ['screening', 'rejected', 'withdrawn'],
  screening: ['meet_greet', 'rejected', 'withdrawn'],
  meet_greet: ['home_check', 'rejected', 'withdrawn'],
  home_check: ['approved', 'rejected', 'withdrawn'],
  approved: ['adopted', 'withdrawn'],
  adopted: [],
  rejected: [],
  withdrawn: []
};
const TERMINAL = ['adopted', 'rejected', 'withdrawn'];

// Create an application. One active application per adopter + pet; the
// unique partial index makes this race-safe under concurrent requests.
router.post('/', auth, requireRole('adopter'), async (req, res) => {
  const { petId, message } = req.body || {};
  if (!petId) return res.status(400).json({ message: 'Pet is required' });
  const pet = await Pet.findById(petId);
  if (!pet) return res.status(404).json({ message: 'Pet not found' });
  if (pet.status !== 'available') return res.status(400).json({ message: 'This pet is not available for adoption right now' });
  const existing = await Application.findOne({ adopter: req.user.id, pet: petId, status: { $nin: TERMINAL } });
  if (existing) return res.status(409).json({ message: 'You already have an active application for this pet' });

  let matchScore = null;
  const profile = await MatchProfile.findOne({ user: req.user.id });
  if (profile) matchScore = scorePet(profile.toObject(), pet.toObject()).score;

  try {
    const app = await Application.create({
      adopter: req.user.id,
      pet: petId,
      shelter: pet.shelter,
      message: message || '',
      matchScore,
      audit: [{ from: '', to: 'submitted', by: req.user.id, note: 'Application submitted' }]
    });
    return res.status(201).json(app);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You already have an active application for this pet' });
    return res.status(400).json({ message: err.message });
  }
});

// List: adopters see their own; shelter staff see their shelter's;
// admins see everything (optional ?status= filter).
router.get('/', auth, async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.user.role === 'adopter') q.adopter = req.user.id;
  else if (req.user.role === 'shelter') {
    if (!req.user.shelter) return res.json([]);
    q.shelter = req.user.shelter;
  }
  const apps = await Application.find(q)
    .populate('pet', 'name species breed size status')
    .populate('adopter', 'name email')
    .populate('shelter', 'name city')
    .sort({ updatedAt: -1 });
  return res.json(apps);
});

router.get('/:id', auth, async (req, res) => {
  const app = await Application.findById(req.params.id)
    .populate('pet')
    .populate('adopter', 'name email city phone')
    .populate('shelter', 'name city')
    .populate('audit.by', 'name role');
  if (!app) return res.status(404).json({ message: 'Application not found' });
  const isOwner = String(app.adopter._id) === req.user.id;
  const isShelter = req.user.role === 'shelter' && req.user.shelter && String(app.shelter._id) === String(req.user.shelter);
  if (!isOwner && !isShelter && req.user.role !== 'admin') return res.status(403).json({ message: 'Not your application' });
  return res.json(app);
});

// Move an application to its next stage. Illegal jumps are rejected and
// every successful transition is appended to the audit trail.
router.post('/:id/transition', auth, async (req, res) => {
  const { to, note } = req.body || {};
  if (!to || !Object.keys(TRANSITIONS).includes(to)) return res.status(400).json({ message: 'Invalid target stage' });
  const app = await Application.findById(req.params.id).populate('pet');
  if (!app) return res.status(404).json({ message: 'Application not found' });

  const isShelter = req.user.role === 'shelter' && req.user.shelter && String(app.shelter) === String(req.user.shelter);
  const isAdmin = req.user.role === 'admin';
  const isAdopter = req.user.role === 'adopter' && String(app.adopter) === req.user.id;
  // Adopters may only withdraw their own application; shelter staff and
  // admins drive the pipeline forward.
  if (to === 'withdrawn') {
    if (!isAdopter && !isShelter && !isAdmin) return res.status(403).json({ message: 'Not allowed' });
  } else if (!isShelter && !isAdmin) {
    return res.status(403).json({ message: 'Only shelter staff can move an application forward' });
  }

  const allowed = TRANSITIONS[app.status] || [];
  if (!allowed.includes(to)) {
    return res.status(400).json({ message: `Cannot move from ${app.status} to ${to}. Allowed next steps: ${allowed.join(', ') || 'none'}` });
  }
  const from = app.status;
  app.status = to;
  app.audit.push({ from, to, by: req.user.id, note: note || '' });
  await app.save();

  // Keep the pet listing in step with the pipeline.
  if (to === 'approved') await Pet.findByIdAndUpdate(app.pet._id, { status: 'pending' });
  if (to === 'adopted') await Pet.findByIdAndUpdate(app.pet._id, { status: 'adopted', adoptedAt: new Date() });
  if (to === 'rejected' || to === 'withdrawn') {
    const pet = await Pet.findById(app.pet._id);
    if (pet && pet.status === 'pending') await Pet.findByIdAndUpdate(pet._id, { status: 'available' });
  }
  return res.json(app);
});

module.exports = router;

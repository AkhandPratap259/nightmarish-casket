const express = require('express');
const { MatchProfile, Pet } = require('../models/models');
const { auth } = require('../middleware/auth');
const { scorePet } = require('../utils/match');

const router = express.Router();

// Save (or replace) the signed-in adopter's lifestyle quiz answers.
router.post('/quiz', auth, async (req, res) => {
  const fields = ['homeType', 'activityLevel', 'experience', 'hoursAway', 'otherPets', 'children', 'sizePref', 'agePref', 'speciesPref'];
  const data = {};
  fields.forEach((f) => { if (req.body[f] !== undefined) data[f] = req.body[f]; });
  const required = ['homeType', 'activityLevel', 'experience', 'hoursAway'];
  const missing = required.filter((f) => data[f] === undefined || data[f] === '');
  if (missing.length) return res.status(400).json({ message: `Missing quiz answers: ${missing.join(', ')}` });
  try {
    const profile = await MatchProfile.findOneAndUpdate(
      { user: req.user.id },
      { ...data, user: req.user.id },
      { new: true, upsert: true, runValidators: true }
    );
    return res.json(profile);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.get('/quiz', auth, async (req, res) => {
  const profile = await MatchProfile.findOne({ user: req.user.id });
  return res.json(profile || null);
});

// Scored pets for the signed-in adopter: every available pet with a
// 0–100 score and a per-factor breakdown. Scores recompute on every call,
// so they always reflect the latest quiz answers and pet profiles.
router.get('/scored', auth, async (req, res) => {
  const profile = await MatchProfile.findOne({ user: req.user.id });
  if (!profile) return res.status(400).json({ message: 'Take the match quiz first' });
  const pets = await Pet.find({ status: 'available' }).populate('shelter', 'name city');
  const scored = pets
    .map((pet) => {
      if (profile.speciesPref !== 'any' && pet.species !== profile.speciesPref) return null;
      const { score, factors } = scorePet(profile.toObject(), pet.toObject());
      return { pet, score, factors };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return res.json({ profile, results: scored });
});

module.exports = router;

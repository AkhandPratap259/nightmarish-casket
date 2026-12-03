const express = require('express');
const Shift = require('../models/Shift');
const Signup = require('../models/Signup');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { reliabilityScore } = require('../lib/causes');
const { withCoverage } = require('../lib/coverage');

const router = express.Router();

// Transparent match scoring, 0–100, with a named factor for every point.
// Skills 40 · no time clash 25 · same neighbourhood 15 · reliability 20.
function scoreShiftFor(volunteer, shift, coverage) {
  const factors = [];
  const needed = shift.requiredSkills || [];
  const mine = volunteer.skills || [];
  let skillScore = 40;
  if (needed.length) {
    const hit = needed.filter((s) => mine.includes(s)).length;
    skillScore = Math.round((hit / needed.length) * 40);
    factors.push({ name: 'Skills', points: skillScore, max: 40, detail: `${hit} of ${needed.length} required skills` });
  } else {
    factors.push({ name: 'Skills', points: 40, max: 40, detail: 'No specific skills required' });
  }
  factors.push({ name: 'Availability', points: 25, max: 25, detail: 'No clash with your confirmed shifts' });
  const sameArea = volunteer.neighbourhood
    && shift.opportunity?.neighbourhood
    && volunteer.neighbourhood.toLowerCase() === shift.opportunity.neighbourhood.toLowerCase();
  factors.push({
    name: 'Nearby', points: sameArea ? 15 : 0, max: 15,
    detail: sameArea ? `In your neighbourhood (${volunteer.neighbourhood})` : 'A different neighbourhood'
  });
  const rel = reliabilityScore(volunteer);
  const relPoints = Math.round(rel * 20);
  factors.push({
    name: 'Reliability', points: relPoints, max: 20,
    detail: rel >= 1 ? 'Perfect attendance record' : `${Math.round(rel * 100)}% attendance`
  });
  const total = factors.reduce((n, f) => n + f.points, 0);
  return { score: total, factors };
}

// Best-fitting open shifts for me.
router.get('/me', auth, async (req, res) => {
  const me = await User.findById(req.user.id);
  const myConfirmed = await Signup.find({ volunteer: req.user.id, status: 'confirmed' })
    .populate('shift', 'startsAt endsAt status');
  const shifts = await Shift.find({ status: 'scheduled', startsAt: { $gt: new Date() } })
    .populate('opportunity', 'title cause location neighbourhood')
    .sort({ startsAt: 1 });
  const covered = await withCoverage(shifts);
  const scored = covered.map((shift) => {
    const clash = myConfirmed.some((s) => s.shift && s.shift.status === 'scheduled'
      && s.shift.startsAt < shift.endsAt && shift.startsAt < s.shift.endsAt);
    const { score, factors } = scoreShiftFor(me, shift, shift.coverage);
    const avail = factors.find((f) => f.name === 'Availability');
    if (clash) {
      avail.points = 0;
      avail.detail = 'Clashes with a shift you are confirmed for';
    }
    const total = factors.reduce((n, f) => n + f.points, 0);
    return { shift, score: total, factors, clash };
  });
  scored.sort((a, b) => b.score - a.score);
  res.json(scored);
});

// Rank volunteers for one shift (organiser view): best fits first.
router.get('/shift/:id', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const shift = await Shift.findById(req.params.id)
    .populate('opportunity', 'title cause location neighbourhood');
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const volunteers = await User.find({ role: 'volunteer' }).sort({ hoursVerified: -1 }).limit(50);
  const signedUp = new Set((await Signup.find({ shift: shift._id })
    .select('volunteer')).map((s) => s.volunteer.toString()));
  const ranked = volunteers
    .filter((v) => !signedUp.has(v._id.toString()))
    .map((v) => {
      const { score, factors } = scoreShiftFor(v, shift);
      return { volunteer: v.toPublic(), score, factors };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  res.json(ranked);
});

module.exports = router;

const express = require('express');
const Gig = require('../models/Gig');
const User = require('../models/User');
const Venue = require('../models/Venue');
const { computeMatch } = require('../lib/match');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Ranked musicians for one gig, with the transparent per-factor score.
// Venue owner or admin only — a musician sees their own score on the
// gig detail page instead.
router.get('/gigs/:gigId', auth, requireRole('venue', 'admin'), async (req, res) => {
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  const venue = await Venue.findById(gig.venue);
  if (req.user.role !== 'admin' && String(venue.owner) !== req.user.id) {
    return res.status(403).json({ message: 'Only the venue can see match scores for this gig' });
  }
  const musicians = await User.find({ role: 'musician' });
  const ranked = musicians
    .map((m) => ({ musician: m.toPublic(), ...computeMatch(m, gig) }))
    .sort((a, b) => b.score - a.score);
  res.json({ gigId: gig._id, ranked });
});

// The signed-in musician's own score for one gig.
router.get('/gigs/:gigId/me', auth, requireRole('musician'), async (req, res) => {
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) return res.status(404).json({ message: 'Gig not found' });
  const musician = await User.findById(req.user.id);
  res.json({ gigId: gig._id, ...computeMatch(musician, gig) });
});

module.exports = router;

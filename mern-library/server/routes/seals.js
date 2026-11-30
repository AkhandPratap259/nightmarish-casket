const express = require('express');
const { Seal } = require('../models/models');
const { auth } = require('../middleware/auth');
const { SEALS } = require('../lib/library');

const router = express.Router();

// Every seal definition with whether this member has earned it.
router.get('/mine', auth, async (req, res) => {
  const earned = await Seal.find({ member: req.user.id }).lean();
  const byId = new Map(earned.map((s) => [s.sealId, s.awardedAt]));
  res.json(SEALS.map((s) => ({ ...s, earned: byId.has(s.id), awardedAt: byId.get(s.id) || null })));
});

module.exports = router;

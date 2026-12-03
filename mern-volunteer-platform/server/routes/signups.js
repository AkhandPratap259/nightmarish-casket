const express = require('express');
const Signup = require('../models/Signup');
const { auth } = require('../middleware/auth');

const router = express.Router();

// My sign-ups, grouped by the client into Kanban lanes.
router.get('/mine', auth, async (req, res) => {
  const signups = await Signup.find({ volunteer: req.user.id })
    .populate({ path: 'shift', populate: { path: 'opportunity', select: 'title cause location neighbourhood' } })
    .sort({ createdAt: -1 });
  res.json(signups.filter((s) => s.shift));
});

module.exports = router;

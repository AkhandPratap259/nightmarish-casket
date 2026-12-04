const express = require('express');
const Follow = require('../models/Follow');
const User = require('../models/User');
const Venue = require('../models/Venue');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/mine', auth, async (req, res) => {
  const follows = await Follow.find({ follower: req.user.id }).sort({ createdAt: -1 }).lean();
  const out = [];
  for (const f of follows) {
    if (f.targetType === 'musician') {
      const u = await User.findById(f.targetId).lean();
      if (u) out.push({ id: f._id, targetType: 'musician', targetId: u._id, name: u.actName || u.name, detail: (u.genres || []).join(' · '), city: u.city });
    } else {
      const v = await Venue.findById(f.targetId).lean();
      if (v) out.push({ id: f._id, targetType: 'venue', targetId: v._id, name: v.name, detail: v.stage, city: v.city });
    }
  }
  res.json(out);
});

router.post('/', auth, async (req, res) => {
  const { targetType, targetId } = req.body || {};
  if (!['musician', 'venue'].includes(targetType) || !targetId) {
    return res.status(400).json({ message: 'targetType (musician or venue) and targetId are required' });
  }
  if (targetType === 'musician') {
    const u = await User.findById(targetId);
    if (!u || u.role !== 'musician') return res.status(404).json({ message: 'Musician not found' });
  } else {
    const v = await Venue.findById(targetId);
    if (!v) return res.status(404).json({ message: 'Venue not found' });
  }
  if (await Follow.findOne({ follower: req.user.id, targetType, targetId })) {
    return res.status(409).json({ message: 'Already following' });
  }
  const follow = await Follow.create({ follower: req.user.id, targetType, targetId });
  res.status(201).json({ id: follow._id, targetType, targetId });
});

router.delete('/:id', auth, async (req, res) => {
  const follow = await Follow.findOne({ _id: req.params.id, follower: req.user.id });
  if (!follow) return res.status(404).json({ message: 'Follow not found' });
  await follow.deleteOne();
  res.json({ message: 'Unfollowed' });
});

module.exports = router;

const express = require('express');
const Session = require('../models/Session');
const { auth } = require('../middleware/auth');
const router = express.Router();

function overlaps(a, b) { return Math.abs(new Date(a).getTime() - new Date(b).getTime()) < 2 * 60 * 60 * 1000; }

router.get('/', auth, async (req, res) => {
  const items = await Session.find({ user: req.userId }).populate('targets.object').sort({ date: 1 });
  res.json(items);
});
router.post('/', auth, async (req, res) => {
  try {
    const { date } = req.body;
    if (!date) return res.status(400).json({ message: 'Date is required' });
    const existing = await Session.find({ user: req.userId, status: 'planned' });
    if (existing.some((s) => overlaps(s.date, date))) return res.status(409).json({ message: 'Another planned session starts within 2 hours of this time' });
    const s = await Session.create({ ...req.body, user: req.userId });
    res.status(201).json(await s.populate('targets.object'));
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.get('/:id', auth, async (req, res) => {
  const s = await Session.findOne({ _id: req.params.id, user: req.userId }).populate('targets.object');
  if (!s) return res.status(404).json({ message: 'Session not found' });
  res.json(s);
});
router.put('/:id', auth, async (req, res) => {
  const s = await Session.findOneAndUpdate({ _id: req.params.id, user: req.userId }, req.body, { new: true, runValidators: true }).populate('targets.object');
  if (!s) return res.status(404).json({ message: 'Session not found' });
  res.json(s);
});
router.delete('/:id', auth, async (req, res) => {
  const s = await Session.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!s) return res.status(404).json({ message: 'Session not found' });
  res.json({ message: 'Deleted' });
});
router.post('/:id/targets', auth, async (req, res) => {
  const s = await Session.findOne({ _id: req.params.id, user: req.userId });
  if (!s) return res.status(404).json({ message: 'Session not found' });
  const { object, notes } = req.body;
  if (s.targets.some((t) => String(t.object) === String(object))) return res.status(409).json({ message: 'This object is already a target of this session' });
  s.targets.push({ object, notes: notes || '' });
  await s.save();
  res.status(201).json(await s.populate('targets.object'));
});
router.delete('/:id/targets/:objectId', auth, async (req, res) => {
  const s = await Session.findOne({ _id: req.params.id, user: req.userId });
  if (!s) return res.status(404).json({ message: 'Session not found' });
  s.targets = s.targets.filter((t) => String(t.object) !== req.params.objectId);
  await s.save();
  res.json(await s.populate('targets.object'));
});
module.exports = router;

const express = require('express');
const ObservationLog = require('../models/ObservationLog');
const { auth } = require('../middleware/auth');
const router = express.Router();
const canAccess = (log, req) => String(log.user) === req.userId || req.userRole === 'admin';

router.get('/', auth, async (req, res) => {
  const q = req.userRole === 'admin' && req.query.all === 'true' ? {} : { user: req.userId };
  const items = await ObservationLog.find(q).populate('object session').sort({ date: -1 }).limit(100);
  res.json(items);
});
router.post('/', auth, async (req, res) => {
  try {
    const log = await ObservationLog.create({ ...req.body, user: req.userId });
    const populated = await log.populate('object session');
    const io = req.app.get('io');
    if (io) io.to('public-feed').emit('log:created', populated);
    res.status(201).json(populated);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
router.get('/:id', auth, async (req, res) => {
  const log = await ObservationLog.findById(req.params.id).populate('object session');
  if (!log || !canAccess(log, req)) return res.status(404).json({ message: 'Log not found' });
  res.json(log);
});
router.put('/:id', auth, async (req, res) => {
  const log = await ObservationLog.findById(req.params.id);
  if (!log || !canAccess(log, req)) return res.status(404).json({ message: 'Log not found' });
  Object.assign(log, req.body); await log.save();
  res.json(await log.populate('object session'));
});
router.delete('/:id', auth, async (req, res) => {
  const log = await ObservationLog.findById(req.params.id);
  if (!log || !canAccess(log, req)) return res.status(404).json({ message: 'Log not found' });
  await log.deleteOne(); res.json({ message: 'Deleted' });
});
module.exports = router;

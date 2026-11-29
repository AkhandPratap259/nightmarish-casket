const express = require('express');
const Equipment = require('../models/Equipment');
const { auth } = require('../middleware/auth');
const router = express.Router();
router.get('/', auth, async (req, res) => res.json(await Equipment.find({ user: req.userId }).sort({ createdAt: -1 })));
router.post('/', auth, async (req, res) => {
  try { res.status(201).json(await Equipment.create({ ...req.body, user: req.userId })); }
  catch (e) { res.status(400).json({ message: e.message }); }
});
router.put('/:id', auth, async (req, res) => {
  const item = await Equipment.findOneAndUpdate({ _id: req.params.id, user: req.userId }, req.body, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ message: 'Equipment not found' });
  res.json(item);
});
router.delete('/:id', auth, async (req, res) => {
  const item = await Equipment.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!item) return res.status(404).json({ message: 'Equipment not found' });
  res.json({ message: 'Deleted' });
});
module.exports = router;

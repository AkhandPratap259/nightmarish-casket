const express = require('express');
const CelestialObject = require('../models/CelestialObject');
const { auth, adminOnly } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search, type, constellation, sort = 'magnitude', page = 1, limit = 20 } = req.query;
    const q = {};
    if (type) q.type = type;
    if (constellation) q.constellation = new RegExp(constellation, 'i');
    if (search) q.$or = [{ name: new RegExp(search, 'i') }, { catalogueId: new RegExp(search, 'i') }, { constellation: new RegExp(search, 'i') }];
    const sortMap = { magnitude: { magnitude: 1 }, name: { name: 1 }, bestMonth: { bestMonth: 1 } };
    const total = await CelestialObject.countDocuments(q);
    const items = await CelestialObject.find(q).sort(sortMap[sort] || { magnitude: 1 }).skip((+page - 1) * +limit).limit(+limit);
    res.json({ total, page: +page, pages: Math.ceil(total / +limit), items });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get('/:id', async (req, res) => {
  const o = await CelestialObject.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Object not found' });
  res.json(o);
});
router.post('/', auth, adminOnly, async (req, res) => {
  try { const o = await CelestialObject.create(req.body); res.status(201).json(o); }
  catch (e) { res.status(400).json({ message: e.message }); }
});
router.put('/:id', auth, adminOnly, async (req, res) => {
  const o = await CelestialObject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!o) return res.status(404).json({ message: 'Object not found' });
  res.json(o);
});
router.delete('/:id', auth, adminOnly, async (req, res) => {
  const o = await CelestialObject.findByIdAndDelete(req.params.id);
  if (!o) return res.status(404).json({ message: 'Object not found' });
  res.json({ message: 'Deleted' });
});
module.exports = router;

const express = require('express');
const Box = require('../models/Box');
const Farm = require('../models/Farm');
const { computeFreshness } = require('../lib/freshness');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
function withFreshness(box) {
  const plain = box.toObject ? box.toObject() : box;
  const farm = plain.farm && typeof plain.farm === 'object' ? plain.farm : null;
  return { ...plain, freshness: computeFreshness(plain, farm) };
}
router.get('/', async (req, res) => {
  const q = {};
  if (req.query.farm) q.farm = req.query.farm;
  if (req.query.week) q.week = req.query.week;
  let boxes = await Box.find(q).populate('farm', 'name area distanceKm farming').sort({ harvestDate: -1 });
  boxes = boxes.map(withFreshness);
  if (req.query.inSeason === 'true') boxes = boxes.filter((b) => (b.items || []).every((i) => i.inSeason));
  if (req.query.maxPrice) boxes = boxes.filter((b) => b.price <= Number(req.query.maxPrice));
  const sort = req.query.sort || 'freshest';
  if (sort === 'freshest') boxes.sort((a, b) => b.freshness.score - a.freshness.score);
  else if (sort === 'cheapest') boxes.sort((a, b) => a.price - b.price);
  else if (sort === 'stock') boxes.sort((a, b) => a.stock - b.stock);
  res.json(boxes);
});
router.get('/:id', async (req, res) => {
  const box = await Box.findById(req.params.id).populate('farm', 'name area distanceKm farming description');
  if (!box) return res.status(404).json({ message: 'Box not found' });
  res.json(withFreshness(box));
});
router.post('/', auth, requireRole('farmer', 'admin'), async (req, res) => {
  const { name, farm: farmId, week, harvestDate, items, price, marketPrice, stock, serves, description, tags } = req.body || {};
  if (!name || !farmId || !week || !harvestDate || price === undefined || marketPrice === undefined || stock === undefined) {
    return res.status(400).json({ message: 'Name, farm, week, harvest date, prices and stock are required' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !/^\d{4}-\d{2}-\d{2}$/.test(harvestDate)) {
    return res.status(400).json({ message: 'Week and harvest date must be YYYY-MM-DD' });
  }
  const farm = await Farm.findById(farmId);
  if (!farm) return res.status(404).json({ message: 'Farm not found' });
  // A farmer may only list boxes for their own farm; admins may list for any.
  if (req.user.role === 'farmer' && String(farm.owner) !== req.user.id) {
    return res.status(403).json({ message: 'You can only list boxes for your own farm' });
  }
  const cleanItems = Array.isArray(items) ? items.filter((i) => i && i.name).map((i) => ({ name: String(i.name), qty: String(i.qty || ''), inSeason: i.inSeason !== false })) : [];
  if (!cleanItems.length) return res.status(400).json({ message: 'Add at least one item to the box' });
  const box = await Box.create({
    name: name.trim(), farm: farm._id, week, harvestDate, items: cleanItems,
    price: Number(price), marketPrice: Number(marketPrice), stock: Math.max(0, Math.floor(Number(stock))),
    serves: Math.max(1, Number(serves) || 4), description: description || '',
    tags: Array.isArray(tags) ? tags.map(String) : [], createdBy: req.user.id
  });
  const full = await Box.findById(box._id).populate('farm', 'name area distanceKm farming');
  res.status(201).json(withFreshness(full));
});
module.exports = router;

const express = require('express');
const Offer = require('../models/Offer');
const { auth, requireRole } = require('../middleware/auth');
const { CATEGORIES } = require('../lib/categories');

const router = express.Router();

function cleanTags(tags) {
  if (!Array.isArray(tags)) return [];
  return tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 8);
}

router.get('/', async (req, res) => {
  const { category, q, locationType, status } = req.query;
  const filter = {};
  if (CATEGORIES.includes(category)) filter.category = category;
  if (locationType) filter.locationType = locationType;
  filter.status = status === 'all' ? { $in: ['open', 'paused', 'closed'] } : (status || 'open');
  if (q) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { tags: rx }, { neighbourhood: rx }];
  }
  const offers = await Offer.find(filter)
    .populate('provider', 'name neighbourhood ratingAvg ratingCount skills')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ offers });
});

router.get('/categories', (req, res) => res.json({ categories: CATEGORIES }));

router.get('/:id', async (req, res) => {
  const offer = await Offer.findById(req.params.id)
    .populate('provider', 'name bio neighbourhood ratingAvg ratingCount skills');
  if (!offer) return res.status(404).json({ message: 'Offer not found' });
  res.json({ offer });
});

router.post('/', auth, async (req, res) => {
  const { title, category, description, hoursAvailable, locationType, neighbourhood, tags } = req.body || {};
  if (!title || !category || !description || hoursAvailable == null) {
    return res.status(400).json({ message: 'Title, category, description and hours are required' });
  }
  if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Unknown skill category' });
  const hours = Number(hoursAvailable);
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 40) {
    return res.status(400).json({ message: 'Hours must be between 0.5 and 40' });
  }
  const offer = await Offer.create({
    provider: req.user.id,
    title: title.trim(),
    category,
    description: description.trim(),
    hoursAvailable: hours,
    locationType: ['remote', 'in-person', 'either'].includes(locationType) ? locationType : 'either',
    neighbourhood: (neighbourhood || '').trim(),
    tags: cleanTags(tags)
  });
  req.app.get('io')?.emit('offer:created', { id: offer._id });
  res.status(201).json({ offer });
});

router.patch('/:id', auth, async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) return res.status(404).json({ message: 'Offer not found' });
  const isOwner = String(offer.provider) === req.user.id;
  if (!isOwner && !['coordinator', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only the provider or a coordinator can edit this offer' });
  }
  const { title, description, hoursAvailable, locationType, neighbourhood, tags, status } = req.body || {};
  if (title != null) offer.title = String(title).trim();
  if (description != null) offer.description = String(description).trim();
  if (hoursAvailable != null) {
    const hours = Number(hoursAvailable);
    if (!Number.isFinite(hours) || hours < 0 || hours > 40) {
      return res.status(400).json({ message: 'Hours must be between 0 and 40' });
    }
    offer.hoursAvailable = hours;
    if (hours === 0) offer.status = 'closed';
  }
  if (locationType) offer.locationType = locationType;
  if (neighbourhood != null) offer.neighbourhood = String(neighbourhood).trim();
  if (tags) offer.tags = cleanTags(tags);
  if (status && ['open', 'paused', 'closed'].includes(status)) offer.status = status;
  await offer.save();
  res.json({ offer });
});

router.delete('/:id', auth, async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) return res.status(404).json({ message: 'Offer not found' });
  const isOwner = String(offer.provider) === req.user.id;
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the provider or an admin can remove this offer' });
  }
  await offer.deleteOne();
  res.json({ message: 'Offer removed' });
});

module.exports = router;

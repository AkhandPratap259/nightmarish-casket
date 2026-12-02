const express = require('express');
const HelpRequest = require('../models/HelpRequest');
const { auth } = require('../middleware/auth');
const { CATEGORIES } = require('../lib/categories');

const router = express.Router();

router.get('/', async (req, res) => {
  const { category, q, urgency, status } = req.query;
  const filter = {};
  if (CATEGORIES.includes(category)) filter.category = category;
  if (urgency) filter.urgency = urgency;
  filter.status = status === 'all'
    ? { $in: ['open', 'matched', 'fulfilled', 'cancelled'] }
    : (status || 'open');
  if (q) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { neighbourhood: rx }];
  }
  const requests = await HelpRequest.find(filter)
    .populate('requester', 'name neighbourhood ratingAvg ratingCount')
    .sort({ urgency: 1, createdAt: -1 })
    .limit(100);
  res.json({ requests });
});

router.get('/:id', async (req, res) => {
  const request = await HelpRequest.findById(req.params.id)
    .populate('requester', 'name bio neighbourhood ratingAvg ratingCount skills');
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json({ request });
});

router.post('/', auth, async (req, res) => {
  const { title, category, description, hoursNeeded, urgency, preferredTime, locationType, neighbourhood } = req.body || {};
  if (!title || !category || !description || hoursNeeded == null) {
    return res.status(400).json({ message: 'Title, category, description and hours are required' });
  }
  if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Unknown skill category' });
  const hours = Number(hoursNeeded);
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 40) {
    return res.status(400).json({ message: 'Hours must be between 0.5 and 40' });
  }
  const request = await HelpRequest.create({
    requester: req.user.id,
    title: title.trim(),
    category,
    description: description.trim(),
    hoursNeeded: hours,
    urgency: ['low', 'normal', 'high'].includes(urgency) ? urgency : 'normal',
    preferredTime: (preferredTime || '').trim(),
    locationType: ['remote', 'in-person', 'either'].includes(locationType) ? locationType : 'either',
    neighbourhood: (neighbourhood || '').trim()
  });
  req.app.get('io')?.emit('request:created', { id: request._id });
  res.status(201).json({ request });
});

router.patch('/:id', auth, async (req, res) => {
  const request = await HelpRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const isOwner = String(request.requester) === req.user.id;
  if (!isOwner && !['coordinator', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Only the requester or a coordinator can edit this request' });
  }
  const { title, description, hoursNeeded, urgency, preferredTime, status } = req.body || {};
  if (title != null) request.title = String(title).trim();
  if (description != null) request.description = String(description).trim();
  if (hoursNeeded != null) {
    const hours = Number(hoursNeeded);
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 40) {
      return res.status(400).json({ message: 'Hours must be between 0.5 and 40' });
    }
    request.hoursNeeded = hours;
  }
  if (urgency && ['low', 'normal', 'high'].includes(urgency)) request.urgency = urgency;
  if (preferredTime != null) request.preferredTime = String(preferredTime).trim();
  if (status && ['open', 'matched', 'fulfilled', 'cancelled'].includes(status)) request.status = status;
  await request.save();
  res.json({ request });
});

router.delete('/:id', auth, async (req, res) => {
  const request = await HelpRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const isOwner = String(request.requester) === req.user.id;
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the requester or an admin can remove this request' });
  }
  await request.deleteOne();
  res.json({ message: 'Request removed' });
});

module.exports = router;

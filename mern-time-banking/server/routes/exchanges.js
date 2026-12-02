const express = require('express');
const Exchange = require('../models/Exchange');
const Offer = require('../models/Offer');
const HelpRequest = require('../models/HelpRequest');
const User = require('../models/User');
const LedgerEntry = require('../models/LedgerEntry');
const { auth } = require('../middleware/auth');

const router = express.Router();

function validHours(h) {
  const n = Number(h);
  if (!Number.isFinite(n) || n < 0.5 || n > 8) return null;
  if (Math.round(n * 2) !== n * 2) return null; // half-hour steps only
  return n;
}

function isParty(exchange, userId) {
  return String(exchange.provider) === userId || String(exchange.requester) === userId;
}

// Book an offer (you are the requester) or answer a request (you are the
// provider). Exactly one of offerId / requestId.
router.post('/', auth, async (req, res) => {
  const { offerId, requestId, hours, scheduledAt, notes } = req.body || {};
  const hrs = validHours(hours);
  if (!hrs) return res.status(400).json({ message: 'Hours must be 0.5–8 in half-hour steps' });
  if ((offerId && requestId) || (!offerId && !requestId)) {
    return res.status(400).json({ message: 'Give exactly one of offerId or requestId' });
  }

  let providerId; let requesterId; let offer = null; let request = null;
  if (offerId) {
    offer = await Offer.findById(offerId);
    if (!offer) return res.status(404).json({ message: 'Offer not found' });
    if (offer.status !== 'open') return res.status(409).json({ message: 'That offer is not open' });
    if (String(offer.provider) === req.user.id) {
      return res.status(400).json({ message: 'You cannot book your own offer' });
    }
    if (hrs > offer.hoursAvailable) {
      return res.status(409).json({ message: `That offer has ${offer.hoursAvailable} hours left` });
    }
    providerId = offer.provider; requesterId = req.user.id;
  } else {
    request = await HelpRequest.findById(requestId);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (!['open', 'matched'].includes(request.status)) {
      return res.status(409).json({ message: 'That request is no longer open' });
    }
    if (String(request.requester) === req.user.id) {
      return res.status(400).json({ message: 'You cannot answer your own request' });
    }
    if (hrs > request.hoursNeeded) {
      return res.status(409).json({ message: `That request needs ${request.hoursNeeded} hours` });
    }
    providerId = req.user.id; requesterId = request.requester;
  }

  const exchange = await Exchange.create({
    offer: offer ? offer._id : null,
    request: request ? request._id : null,
    provider: providerId,
    requester: requesterId,
    hours: hrs,
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    notes: (notes || '').trim()
  });
  if (request && request.status === 'open') {
    request.status = 'matched';
    await request.save();
  }
  req.app.get('io')?.emit('exchange:updated', { id: exchange._id, status: 'proposed' });
  res.status(201).json({ exchange });
});

router.get('/mine', auth, async (req, res) => {
  const exchanges = await Exchange.find({
    $or: [{ provider: req.user.id }, { requester: req.user.id }]
  })
    .populate('provider', 'name neighbourhood ratingAvg')
    .populate('requester', 'name neighbourhood ratingAvg')
    .populate('offer', 'title category')
    .populate('request', 'title category')
    .sort({ createdAt: -1 });
  res.json({ exchanges });
});

router.get('/:id', auth, async (req, res) => {
  const exchange = await Exchange.findById(req.params.id)
    .populate('provider', 'name bio neighbourhood ratingAvg ratingCount skills')
    .populate('requester', 'name bio neighbourhood ratingAvg ratingCount skills')
    .populate('offer', 'title category description')
    .populate('request', 'title category description');
  if (!exchange) return res.status(404).json({ message: 'Exchange not found' });
  if (!isParty(exchange, req.user.id) && !['coordinator', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'This exchange is not yours' });
  }
  res.json({ exchange });
});

// Provider confirms: escrow the requester's credits. The atomic
// findOneAndUpdate with the credits >= hours condition makes the hold
// race-safe — two confirms cannot both spend the same credits.
router.post('/:id/confirm', auth, async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);
  if (!exchange) return res.status(404).json({ message: 'Exchange not found' });
  if (String(exchange.provider) !== req.user.id) {
    return res.status(403).json({ message: 'Only the provider can confirm' });
  }
  if (exchange.status !== 'proposed') {
    return res.status(409).json({ message: `Cannot confirm a ${exchange.status} exchange` });
  }
  const held = await User.findOneAndUpdate(
    { _id: exchange.requester, credits: { $gte: exchange.hours } },
    { $inc: { credits: -exchange.hours, creditsReserved: exchange.hours } },
    { new: true }
  );
  if (!held) {
    return res.status(409).json({
      message: `The requester has ${exchange.hours} credits reserved short — they hold fewer than ${exchange.hours} spendable credits`
    });
  }
  await LedgerEntry.create({
    user: exchange.requester, type: 'hold', hours: -exchange.hours,
    balanceAfter: held.credits, exchange: exchange._id,
    note: `Held for exchange with ${exchange.hours}h of help`
  });
  exchange.status = 'confirmed';
  await exchange.save();
  req.app.get('io')?.emit('exchange:updated', { id: exchange._id, status: 'confirmed' });
  res.json({ exchange });
});

// Either party marks it done: the held credits move to the provider.
router.post('/:id/complete', auth, async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);
  if (!exchange) return res.status(404).json({ message: 'Exchange not found' });
  if (!isParty(exchange, req.user.id)) {
    return res.status(403).json({ message: 'Only a party to this exchange can complete it' });
  }
  if (exchange.status !== 'confirmed') {
    return res.status(409).json({ message: `Only a confirmed exchange can be completed (now ${exchange.status})` });
  }
  const requester = await User.findOneAndUpdate(
    { _id: exchange.requester, creditsReserved: { $gte: exchange.hours } },
    { $inc: { creditsReserved: -exchange.hours } },
    { new: true }
  );
  if (!requester) return res.status(409).json({ message: 'The held credits could not be released' });
  const provider = await User.findOneAndUpdate(
    { _id: exchange.provider },
    { $inc: { credits: exchange.hours } },
    { new: true }
  );
  await LedgerEntry.create({
    user: exchange.requester, type: 'spend', hours: -exchange.hours,
    balanceAfter: requester.credits, exchange: exchange._id,
    note: `Paid ${exchange.hours}h for help received`
  });
  await LedgerEntry.create({
    user: exchange.provider, type: 'earn', hours: exchange.hours,
    balanceAfter: provider.credits, exchange: exchange._id,
    note: `Earned ${exchange.hours}h for help given`
  });
  exchange.status = 'completed';
  exchange.completedAt = new Date();
  await exchange.save();

  // Spend down the underlying offer / request.
  if (exchange.offer) {
    const offer = await Offer.findById(exchange.offer);
    if (offer) {
      offer.hoursAvailable = Math.max(0, offer.hoursAvailable - exchange.hours);
      if (offer.hoursAvailable === 0) offer.status = 'closed';
      await offer.save();
    }
  }
  if (exchange.request) {
    const request = await HelpRequest.findById(exchange.request);
    if (request) {
      request.hoursNeeded = Math.max(0, request.hoursNeeded - exchange.hours);
      request.status = request.hoursNeeded === 0 ? 'fulfilled' : 'matched';
      await request.save();
    }
  }
  req.app.get('io')?.emit('exchange:updated', { id: exchange._id, status: 'completed' });
  res.json({ exchange });
});

// Either party cancels: a confirmed exchange releases the escrow.
router.post('/:id/cancel', auth, async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);
  if (!exchange) return res.status(404).json({ message: 'Exchange not found' });
  if (!isParty(exchange, req.user.id)) {
    return res.status(403).json({ message: 'Only a party to this exchange can cancel it' });
  }
  if (!['proposed', 'confirmed'].includes(exchange.status)) {
    return res.status(409).json({ message: `Cannot cancel a ${exchange.status} exchange` });
  }
  if (exchange.status === 'confirmed') {
    const requester = await User.findOneAndUpdate(
      { _id: exchange.requester, creditsReserved: { $gte: exchange.hours } },
      { $inc: { credits: exchange.hours, creditsReserved: -exchange.hours } },
      { new: true }
    );
    if (requester) {
      await LedgerEntry.create({
        user: exchange.requester, type: 'release', hours: exchange.hours,
        balanceAfter: requester.credits, exchange: exchange._id,
        note: 'Held credits returned after cancellation'
      });
    }
  }
  exchange.status = 'cancelled';
  await exchange.save();
  if (exchange.request) {
    const request = await HelpRequest.findById(exchange.request);
    if (request && request.status === 'matched') {
      const stillOpen = await Exchange.exists({
        request: request._id, status: { $in: ['proposed', 'confirmed'] }
      });
      if (!stillOpen) { request.status = 'open'; await request.save(); }
    }
  }
  req.app.get('io')?.emit('exchange:updated', { id: exchange._id, status: 'cancelled' });
  res.json({ exchange });
});

module.exports = router;

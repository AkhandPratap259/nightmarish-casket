const express = require('express');
const Offer = require('../models/Offer');
const HelpRequest = require('../models/HelpRequest');
const { auth } = require('../middleware/auth');

const router = express.Router();

function words(text) {
  return String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
}

// Transparent match scoring, 0–100, with a per-factor breakdown so the
// member can see exactly why an offer ranks where it does.
function scoreOffer(offer, request) {
  const factors = [];
  let total = 0;

  const category = offer.category === request.category ? 40 : 0;
  factors.push({ name: 'Same skill category', points: category, max: 40 });
  total += category;

  const offerWords = new Set([...words(offer.title), ...words(offer.description), ...(offer.tags || [])]);
  const requestWords = new Set([...words(request.title), ...words(request.description)]);
  const shared = [...requestWords].filter((w) => offerWords.has(w)).length;
  const keyword = Math.min(20, shared * 5);
  factors.push({ name: `Shared keywords (${shared})`, points: keyword, max: 20 });
  total += keyword;

  const provider = offer.provider || {};
  const rating = provider.ratingCount > 0
    ? Math.round((provider.ratingAvg / 5) * 15)
    : 8; // no ratings yet: a neutral middle score, not a penalty
  factors.push({
    name: provider.ratingCount > 0 ? `Provider rating ${provider.ratingAvg.toFixed(1)} / 5` : 'No ratings yet',
    points: rating, max: 15
  });
  total += rating;

  let location = 0;
  if (offer.locationType === 'either' || offer.locationType === request.locationType) location = 10;
  else if (offer.locationType === 'remote') location = 5;
  factors.push({ name: 'Location fit', points: location, max: 10 });
  total += location;

  const availability = offer.hoursAvailable >= request.hoursNeeded
    ? 10
    : Math.max(0, Math.round((offer.hoursAvailable / request.hoursNeeded) * 10));
  factors.push({ name: 'Hours available', points: availability, max: 10 });
  total += availability;

  const ageDays = (Date.now() - new Date(offer.createdAt).getTime()) / 86400000;
  const recency = ageDays <= 7 ? 5 : 2;
  factors.push({ name: ageDays <= 7 ? 'Posted this week' : 'Posted earlier', points: recency, max: 5 });
  total += recency;

  return { score: total, factors };
}

function scoreRequest(request, offer) {
  const factors = [];
  let total = 0;
  const category = request.category === offer.category ? 40 : 0;
  factors.push({ name: 'Same skill category', points: category, max: 40 });
  total += category;
  const reqWords = new Set([...words(request.title), ...words(request.description)]);
  const offerWords = new Set([...words(offer.title), ...words(offer.description), ...(offer.tags || [])]);
  const shared = [...reqWords].filter((w) => offerWords.has(w)).length;
  const keyword = Math.min(20, shared * 5);
  factors.push({ name: `Shared keywords (${shared})`, points: keyword, max: 20 });
  total += keyword;
  const urgency = request.urgency === 'high' ? 15 : request.urgency === 'normal' ? 10 : 5;
  factors.push({ name: `Urgency: ${request.urgency}`, points: urgency, max: 15 });
  total += urgency;
  let location = 0;
  if (request.locationType === 'either' || request.locationType === offer.locationType) location = 10;
  else if (request.locationType === 'remote') location = 5;
  factors.push({ name: 'Location fit', points: location, max: 10 });
  total += location;
  const fit = request.hoursNeeded <= offer.hoursAvailable
    ? 10
    : Math.max(0, Math.round((offer.hoursAvailable / request.hoursNeeded) * 10));
  factors.push({ name: 'Hours fit', points: fit, max: 10 });
  total += fit;
  const ageDays = (Date.now() - new Date(request.createdAt).getTime()) / 86400000;
  const recency = ageDays <= 7 ? 5 : 2;
  factors.push({ name: ageDays <= 7 ? 'Posted this week' : 'Posted earlier', points: recency, max: 5 });
  total += recency;
  return { score: total, factors };
}

router.get('/request/:id', auth, async (req, res) => {
  const request = await HelpRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const offers = await Offer.find({ status: 'open' })
    .populate('provider', 'name neighbourhood ratingAvg ratingCount skills');
  const matches = offers
    .map((offer) => {
      const { score, factors } = scoreOffer(offer, request);
      return { offer, score, factors };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  res.json({ request, matches });
});

router.get('/offer/:id', auth, async (req, res) => {
  const offer = await Offer.findById(req.params.id);
  if (!offer) return res.status(404).json({ message: 'Offer not found' });
  const requests = await HelpRequest.find({ status: { $in: ['open', 'matched'] } })
    .populate('requester', 'name neighbourhood ratingAvg ratingCount');
  const matches = requests
    .map((request) => {
      const { score, factors } = scoreRequest(request, offer);
      return { request, score, factors };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  res.json({ offer, matches });
});

module.exports = router;

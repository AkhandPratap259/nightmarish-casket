const express = require('express');
const User = require('../models/User');
const Offer = require('../models/Offer');
const HelpRequest = require('../models/HelpRequest');
const Exchange = require('../models/Exchange');
const LedgerEntry = require('../models/LedgerEntry');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/community', async (req, res) => {
  const [members, openOffers, openRequests, completed] = await Promise.all([
    User.countDocuments({ role: 'member' }),
    Offer.countDocuments({ status: 'open' }),
    HelpRequest.countDocuments({ status: 'open' }),
    Exchange.find({ status: 'completed' })
  ]);
  const hoursExchanged = completed.reduce((s, e) => s + e.hours, 0);
  const topSkills = await Offer.aggregate([
    { $match: { status: 'open' } },
    { $group: { _id: '$category', offers: { $sum: 1 }, hours: { $sum: '$hoursAvailable' } } },
    { $sort: { offers: -1 } },
    { $limit: 6 }
  ]);
  const circulation = await User.aggregate([
    { $group: { _id: null, credits: { $sum: '$credits' }, reserved: { $sum: '$creditsReserved' } } }
  ]);
  const membersForField = await User.find({ role: 'member' })
    .select('name skills credits ratingAvg neighbourhood')
    .sort({ credits: -1 })
    .limit(24);
  const recent = await Exchange.find({ status: 'completed' })
    .populate('provider', 'name')
    .populate('requester', 'name')
    .populate('offer', 'title category')
    .populate('request', 'title category')
    .sort({ completedAt: -1 })
    .limit(5);
  res.json({
    members,
    openOffers,
    openRequests,
    hoursExchanged,
    exchangesCompleted: completed.length,
    creditsInCirculation: circulation[0]?.credits || 0,
    creditsReserved: circulation[0]?.reserved || 0,
    topSkills: topSkills.map((s) => ({ category: s._id, offers: s.offers, hours: s.hours })),
    membersForField,
    recent
  });
});

router.get('/me', auth, async (req, res) => {
  const id = req.user.id;
  const [myOffers, myRequests, myExchanges, ledger] = await Promise.all([
    Offer.countDocuments({ provider: id }),
    HelpRequest.countDocuments({ requester: id }),
    Exchange.find({ $or: [{ provider: id }, { requester: id }] }),
    LedgerEntry.find({ user: id }).sort({ createdAt: -1 }).limit(20)
  ]);
  const given = myExchanges.filter((e) => String(e.provider) === id && e.status === 'completed')
    .reduce((s, e) => s + e.hours, 0);
  const received = myExchanges.filter((e) => String(e.requester) === id && e.status === 'completed')
    .reduce((s, e) => s + e.hours, 0);
  res.json({
    myOffers, myRequests,
    exchanges: myExchanges.length,
    hoursGiven: given,
    hoursReceived: received,
    pending: myExchanges.filter((e) => ['proposed', 'confirmed'].includes(e.status)).length,
    ledger
  });
});

router.get('/admin', auth, requireRole('coordinator', 'admin'), async (req, res) => {
  const [users, offers, requests, exchanges] = await Promise.all([
    User.find().select('name email role credits creditsReserved ratingAvg createdAt').sort({ createdAt: -1 }),
    Offer.find().populate('provider', 'name').sort({ createdAt: -1 }).limit(50),
    HelpRequest.find().populate('requester', 'name').sort({ createdAt: -1 }).limit(50),
    Exchange.find().populate('provider requester', 'name').sort({ createdAt: -1 }).limit(50)
  ]);
  res.json({ users, offers, requests, exchanges });
});

module.exports = router;

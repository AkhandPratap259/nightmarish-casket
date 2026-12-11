const express = require('express');
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const Exchange = require('../models/Exchange');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
const NEXT = { claimed: 'written', written: 'posted', posted: 'delivered' };

function shape(c) {
  const ex = c.exchange && c.exchange.title ? c.exchange : null;
  return {
    id: c._id, status: c.status, note: c.note, totalInr: c.totalInr, createdAt: c.createdAt,
    exchange: ex ? { id: ex._id, title: ex.title, theme: ex.theme, region: ex.region, language: ex.language, postageInr: ex.postageInr, closesAt: ex.closesAt, host: ex.host && ex.host.name ? { id: ex.host._id, name: ex.host.name } : ex.host } : null,
    member: c.member && c.member.name ? { id: c.member._id, name: c.member.name, city: c.member.city } : c.member
  };
}

router.get('/', auth, async (req, res) => {
  let claims;
  if (req.user.role === 'admin') {
    claims = await Claim.find({}).sort({ createdAt: -1 }).populate({ path: 'exchange', populate: { path: 'host', select: 'name' } }).populate('member', 'name city').lean();
  } else if (req.user.role === 'host') {
    const mine = await Exchange.find({ host: req.user.id }).select('_id').lean();
    claims = await Claim.find({ exchange: { $in: mine.map((e) => e._id) } }).sort({ createdAt: -1 })
      .populate({ path: 'exchange', populate: { path: 'host', select: 'name' } }).populate('member', 'name city').lean();
  } else {
    claims = await Claim.find({ member: req.user.id }).sort({ createdAt: -1 })
      .populate({ path: 'exchange', populate: { path: 'host', select: 'name' } }).populate('member', 'name city').lean();
  }
  res.json({ claims: claims.map(shape), count: claims.length });
});

// Atomic slot claim: one conditional update takes the slot, so two members
// racing for the last slot produce exactly one winner.
router.post('/', auth, requireRole('member', 'admin'), async (req, res) => {
  const { exchangeId, note } = req.body || {};
  if (!mongoose.isValidObjectId(exchangeId)) return res.status(404).json({ message: 'Exchange not found' });
  const existing = await Claim.findOne({ exchange: exchangeId, member: req.user.id, status: { $ne: 'cancelled' } });
  if (existing) return res.status(409).json({ message: 'You already hold a slot in this exchange' });
  const ex = await Exchange.findOneAndUpdate(
    { _id: exchangeId, status: 'open', slotsLeft: { $gt: 0 }, closesAt: { $gt: new Date() } },
    { $inc: { slotsLeft: -1 } },
    { new: true }
  );
  if (!ex) {
    const found = await Exchange.findById(exchangeId);
    if (!found) return res.status(404).json({ message: 'Exchange not found' });
    return res.status(409).json({ message: found.status !== 'open' ? 'This exchange is not open' : found.slotsLeft <= 0 ? 'Every slot in this exchange is taken' : 'This exchange has closed' });
  }
  try {
    const claim = await Claim.create({ exchange: ex._id, member: req.user.id, note: String(note || '').trim(), totalInr: ex.postageInr });
    const full = await Claim.findById(claim._id).populate({ path: 'exchange', populate: { path: 'host', select: 'name' } }).populate('member', 'name city').lean();
    const io = req.app.get('io');
    if (io) io.to('postmark').emit('claim:new', { title: ex.title, slotsLeft: ex.slotsLeft });
    res.status(201).json({ claim: shape(full), slotsLeft: ex.slotsLeft });
  } catch (err) {
    await Exchange.updateOne({ _id: ex._id }, { $inc: { slotsLeft: 1 } });
    if (err.code === 11000) return res.status(409).json({ message: 'You already hold a slot in this exchange' });
    throw err;
  }
});

router.patch('/:id/advance', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Claim not found' });
  const claim = await Claim.findById(req.params.id).populate('exchange', 'host title');
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  const next = NEXT[claim.status];
  if (!next) return res.status(409).json({ message: `A ${claim.status} postcard cannot move forward` });
  const isMember = String(claim.member) === String(req.user.id);
  const isHost = claim.exchange && String(claim.exchange.host) === String(req.user.id);
  // The sender writes and posts; the host confirms delivery.
  if (next === 'delivered') {
    if (!isHost && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the host can confirm delivery' });
  } else if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the sender can move this postcard forward' });
  }
  claim.status = next;
  await claim.save();
  const io = req.app.get('io');
  if (io) io.to('postmark').emit('claim:advanced', { title: claim.exchange.title, status: next });
  res.json({ ok: true, status: claim.status });
});

router.patch('/:id/cancel', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Claim not found' });
  const claim = await Claim.findById(req.params.id).populate('exchange', 'host');
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  const isMember = String(claim.member) === String(req.user.id);
  const isHost = claim.exchange && String(claim.exchange.host) === String(req.user.id);
  if (!isMember && !isHost && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the sender or host can cancel this claim' });
  if (claim.status === 'cancelled') return res.status(409).json({ message: 'This claim is already cancelled' });
  if (claim.status === 'delivered') return res.status(409).json({ message: 'A delivered postcard cannot be cancelled' });
  claim.status = 'cancelled';
  await claim.save();
  await Exchange.updateOne({ _id: claim.exchange._id, status: 'open' }, { $inc: { slotsLeft: 1 } });
  res.json({ ok: true, status: claim.status });
});

module.exports = router;

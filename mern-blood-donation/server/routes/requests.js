const express = require('express');
const BloodRequest = require('../models/BloodRequest');
const User = require('../models/User');
const { compatibleDonorGroups, checkEligibility, BLOOD_GROUPS } = require('../utils/compatibility');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

function emit(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

router.get('/', async (req, res) => {
  try {
    const { bloodGroup, urgency, city, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (bloodGroup && BLOOD_GROUPS.includes(bloodGroup)) filter.bloodGroup = bloodGroup;
    if (urgency) filter.urgency = urgency;
    if (city) filter.city = new RegExp(city, 'i');
    if (status) filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      BloodRequest.find(filter).sort({ urgency: 1, createdAt: -1 }).skip(skip).limit(Number(limit)),
      BloodRequest.countDocuments(filter)
    ]);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const { bloodGroup, unitsNeeded, urgency, city, neededBy, notes } = req.body;
    if (!BLOOD_GROUPS.includes(bloodGroup)) return res.status(400).json({ message: 'Invalid blood group' });
    if (!unitsNeeded || unitsNeeded < 1) return res.status(400).json({ message: 'unitsNeeded must be at least 1' });
    const reqDoc = await BloodRequest.create({
      hospital: req.user.id, hospitalName: req.user.name, bloodGroup, unitsNeeded,
      urgency: urgency || 'routine', city, neededBy, notes
    });
    emit(req, 'request:created', reqDoc);
    res.status(201).json(reqDoc);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await BloodRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Request not found' });
    res.json(doc);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Compatibility + eligibility match: only donors who CAN give this group,
// are available, in the same city, and pass the eligibility engine.
router.get('/:id/match', async (req, res) => {
  try {
    const doc = await BloodRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Request not found' });
    const donorGroups = compatibleDonorGroups(doc.bloodGroup);
    const candidates = await User.find({
      role: 'donor', bloodGroup: { $in: donorGroups }, city: new RegExp(`^${doc.city}$`, 'i'), isAvailable: true
    }).select('-passwordHash');
    const eligible = [];
    const ineligible = [];
    for (const d of candidates) {
      const check = checkEligibility(d);
      const pub = d.toPublic();
      if (check.eligible) eligible.push({ ...pub, eligibility: check });
      else ineligible.push({ ...pub, eligibility: check });
    }
    res.json({ request: doc, compatibleDonorGroups: donorGroups, eligible, ineligible, eligibleCount: eligible.length });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Respond / fulfil units — atomic increment guarded against over-fulfilment.
router.post('/:id/respond', auth, async (req, res) => {
  try {
    const units = Math.max(1, Number(req.body.units) || 1);
    const doc = await BloodRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Request not found' });
    if (!['open', 'partially-fulfilled'].includes(doc.status)) {
      return res.status(400).json({ message: `Request is ${doc.status} and cannot accept more units` });
    }
    if (doc.unitsFulfilled + units > doc.unitsNeeded) {
      return res.status(400).json({ message: `Only ${doc.unitsNeeded - doc.unitsFulfilled} unit(s) still needed` });
    }
    const updated = await BloodRequest.findOneAndUpdate(
      { _id: doc._id, unitsFulfilled: doc.unitsFulfilled },
      { $inc: { unitsFulfilled: units } },
      { new: true }
    );
    if (!updated) return res.status(409).json({ message: 'Request changed — please try again' });
    updated.status = updated.unitsFulfilled >= updated.unitsNeeded ? 'fulfilled' : 'partially-fulfilled';
    await updated.save();
    emit(req, 'request:updated', updated);
    res.json(updated);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/:id/cancel', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const doc = await BloodRequest.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
    if (!doc) return res.status(404).json({ message: 'Request not found' });
    emit(req, 'request:updated', doc);
    res.json(doc);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;

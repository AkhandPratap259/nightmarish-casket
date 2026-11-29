const express = require('express');
const BloodUnit = require('../models/BloodUnit');
const { BLOOD_GROUPS, expiryDateFor } = require('../utils/compatibility');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
const LOW_STOCK_THRESHOLD = 2;

function emit(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

router.get('/', async (req, res) => {
  try {
    const { bloodGroup, city, status } = req.query;
    const filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter.city = new RegExp(city, 'i');
    if (status) filter.status = status;
    const items = await BloodUnit.find(filter).sort({ expiryDate: 1 }).limit(200);
    res.json({ items, total: items.length });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/summary', async (req, res) => {
  try {
    const units = await BloodUnit.find();
    const now = new Date();
    const perGroup = {};
    for (const g of BLOOD_GROUPS) perGroup[g] = { available: 0, reserved: 0, used: 0, expired: 0, expiringSoon: 0 };
    for (const u of units) {
      const isPastExpiry = u.expiryDate && u.expiryDate < now;
      const status = u.status === 'available' && isPastExpiry ? 'expired' : u.status;
      perGroup[u.bloodGroup][status] = (perGroup[u.bloodGroup][status] || 0) + 1;
      if (status === 'available' && u.expiryDate && (u.expiryDate - now) < 7 * 86400000) perGroup[u.bloodGroup].expiringSoon += 1;
    }
    const summary = BLOOD_GROUPS.map((g) => ({
      bloodGroup: g,
      ...perGroup[g],
      lowStock: perGroup[g].available <= LOW_STOCK_THRESHOLD
    }));
    res.json({ perGroup: summary, lowStockThreshold: LOW_STOCK_THRESHOLD, generatedAt: now });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const { bloodGroup, collectedDate, bankName, city, donor } = req.body;
    if (!BLOOD_GROUPS.includes(bloodGroup)) return res.status(400).json({ message: 'Invalid blood group' });
    if (!collectedDate || !bankName) return res.status(400).json({ message: 'collectedDate and bankName are required' });
    const unit = await BloodUnit.create({
      bloodGroup, collectedDate, expiryDate: expiryDateFor(collectedDate), bankName, city, donor: donor || undefined
    });
    emit(req, 'inventory:updated', unit);
    res.status(201).json(unit);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/:id/use', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const unit = await BloodUnit.findOneAndUpdate(
      { _id: req.params.id, status: 'available' }, { status: 'used' }, { new: true }
    );
    if (!unit) return res.status(400).json({ message: 'Unit not found or not available' });
    emit(req, 'inventory:updated', unit);
    res.json(unit);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Admin sweep: mark every past-expiry available unit as expired.
router.post('/expire-sweep', auth, requireRole('admin'), async (req, res) => {
  try {
    const result = await BloodUnit.updateMany(
      { status: 'available', expiryDate: { $lt: new Date() } },
      { status: 'expired' }
    );
    emit(req, 'inventory:updated', { sweep: true, modified: result.modifiedCount });
    res.json({ modifiedCount: result.modifiedCount });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;

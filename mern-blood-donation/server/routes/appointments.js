const express = require('express');
const { Appointment, Camp } = require('../models/Appointment');
const BloodUnit = require('../models/BloodUnit');
const User = require('../models/User');
const { checkEligibility, expiryDateFor } = require('../utils/compatibility');
const { auth, requireRole, loadUser } = require('../middleware/auth');

const router = express.Router();

function emit(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

// ---- Appointments ----
router.get('/', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'donor' ? { donor: req.user.id } : {};
    const items = await Appointment.find(filter).populate('camp').populate('donor', 'name bloodGroup city').sort({ date: 1 });
    res.json({ items });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', auth, loadUser, async (req, res) => {
  try {
    const { camp, bankName, date, slot } = req.body;
    if (!date || !slot) return res.status(400).json({ message: 'date and slot are required' });
    const check = checkEligibility(req.dbUser);
    if (!check.eligible) {
      return res.status(400).json({ message: 'Not currently eligible to donate', eligibility: check, reasons: check.reasons });
    }
    const appt = await Appointment.create({
      donor: req.user.id, camp: camp || undefined, bankName: bankName || 'Sunrise Blood Bank',
      date, slot, bloodGroup: req.dbUser.bloodGroup, status: 'booked'
    });
    if (camp) await Camp.findByIdAndUpdate(camp, { $inc: { bookedSlots: 1 } });
    emit(req, 'appointment:created', appt);
    res.status(201).json(appt);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Hold-to-confirm: a booked appointment is only confirmed after the
// deliberate hold gesture on the client — this endpoint records that.
router.post('/:id/confirm', auth, async (req, res) => {
  try {
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, status: 'booked' }, { status: 'confirmed' }, { new: true }
    );
    if (!appt) return res.status(400).json({ message: 'Appointment not found or not in booked state' });
    emit(req, 'appointment:updated', appt);
    res.json(appt);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Completing a donation: stamps the donor's last donation date and
// creates a real BloodUnit (42-day shelf life) in inventory.
router.post('/:id/complete', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id).populate('donor');
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    if (appt.status === 'completed') return res.status(400).json({ message: 'Already completed' });
    appt.status = 'completed';
    await appt.save();
    const collected = new Date();
    await User.findByIdAndUpdate(appt.donor._id, { lastDonationDate: collected });
    const unit = await BloodUnit.create({
      bloodGroup: appt.bloodGroup || appt.donor.bloodGroup, donor: appt.donor._id,
      collectedDate: collected, expiryDate: expiryDateFor(collected),
      bankName: appt.bankName || 'Sunrise Blood Bank', city: appt.donor.city || ''
    });
    emit(req, 'appointment:updated', appt);
    emit(req, 'inventory:updated', unit);
    res.json({ appointment: appt, unit });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/:id/cancel', auth, async (req, res) => {
  try {
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    emit(req, 'appointment:updated', appt);
    res.json(appt);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/:id/no-show', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { status: 'no-show' }, { new: true });
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    res.json(appt);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ---- Camps ----
router.get('/camps/list', async (req, res) => {
  try {
    const { city } = req.query;
    const filter = city ? { city: new RegExp(city, 'i') } : {};
    const items = await Camp.find(filter).sort({ date: 1 });
    res.json({ items });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/camps', auth, requireRole('hospital', 'admin'), async (req, res) => {
  try {
    const { name, city, address, date, startTime, endTime, totalSlots } = req.body;
    if (!name || !city || !date || !startTime || !endTime || !totalSlots) {
      return res.status(400).json({ message: 'name, city, date, startTime, endTime and totalSlots are required' });
    }
    const camp = await Camp.create({ name, city, address, date, startTime, endTime, totalSlots, organizer: req.user.name });
    res.status(201).json(camp);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Join a camp = book an appointment slot at that camp.
router.post('/camps/:id/join', auth, loadUser, async (req, res) => {
  try {
    const camp = await Camp.findById(req.params.id);
    if (!camp) return res.status(404).json({ message: 'Camp not found' });
    if (camp.bookedSlots >= camp.totalSlots) return res.status(400).json({ message: 'Camp is full' });
    const check = checkEligibility(req.dbUser);
    if (!check.eligible) return res.status(400).json({ message: 'Not currently eligible to donate', eligibility: check, reasons: check.reasons });
    const appt = await Appointment.create({
      donor: req.user.id, camp: camp._id, bankName: camp.organizer || 'Sunrise Blood Bank',
      date: camp.date, slot: `${camp.startTime} – ${camp.endTime}`, bloodGroup: req.dbUser.bloodGroup, status: 'booked'
    });
    camp.bookedSlots += 1;
    await camp.save();
    emit(req, 'appointment:created', appt);
    res.status(201).json({ appointment: appt, camp });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;

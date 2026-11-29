const express = require('express');
const User = require('../models/User');
const { Appointment } = require('../models/Appointment');
const { checkEligibility, compatibleRecipientGroups } = require('../utils/compatibility');
const { auth, loadUser } = require('../middleware/auth');

const router = express.Router();

router.get('/me/eligibility', auth, loadUser, async (req, res) => {
  try {
    const check = checkEligibility(req.dbUser);
    const history = await Appointment.find({ donor: req.user.id, status: 'completed' })
      .sort({ date: -1 }).limit(10).populate('camp', 'name city');
    res.json({
      ...check,
      bloodGroup: req.dbUser.bloodGroup,
      canGiveTo: req.dbUser.bloodGroup ? compatibleRecipientGroups(req.dbUser.bloodGroup) : [],
      donationHistory: history
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/me', auth, loadUser, (req, res) => {
  res.json(req.dbUser.toPublic());
});

router.put('/me', auth, loadUser, async (req, res) => {
  try {
    const { name, city, phone, weightKg, haemoglobin, isAvailable, bloodGroup, dateOfBirth } = req.body;
    const u = req.dbUser;
    if (name !== undefined) u.name = name;
    if (city !== undefined) u.city = city;
    if (phone !== undefined) u.phone = phone;
    if (weightKg !== undefined) u.weightKg = weightKg;
    if (haemoglobin !== undefined) u.haemoglobin = haemoglobin;
    if (isAvailable !== undefined) u.isAvailable = isAvailable;
    if (bloodGroup !== undefined) u.bloodGroup = bloodGroup;
    if (dateOfBirth !== undefined) u.dateOfBirth = dateOfBirth;
    await u.save();
    res.json(u.toPublic());
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;

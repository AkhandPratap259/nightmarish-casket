const express = require('express');
const BloodUnit = require('../models/BloodUnit');
const BloodRequest = require('../models/BloodRequest');
const { Appointment } = require('../models/Appointment');
const { BLOOD_GROUPS } = require('../utils/compatibility');

const router = express.Router();

// All figures are computed from live database data — nothing is invented.
router.get('/overview', async (req, res) => {
  try {
    const [units, requests, appointments] = await Promise.all([
      BloodUnit.find(),
      BloodRequest.find(),
      Appointment.find({ status: 'completed' })
    ]);
    const now = new Date();
    const unitsByGroup = BLOOD_GROUPS.map((g) => {
      const groupUnits = units.filter((u) => u.bloodGroup === g);
      return {
        bloodGroup: g,
        available: groupUnits.filter((u) => u.status === 'available' && (!u.expiryDate || u.expiryDate >= now)).length,
        used: groupUnits.filter((u) => u.status === 'used').length,
        expired: groupUnits.filter((u) => u.status === 'expired' || (u.expiryDate && u.expiryDate < now && u.status === 'available')).length
      };
    });
    const donationsPerMonth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleString('en-GB', { month: 'short', year: 'numeric' });
      const count = appointments.filter((a) => {
        const ad = new Date(a.date);
        return ad.getFullYear() === d.getFullYear() && ad.getMonth() === d.getMonth();
      }).length;
      donationsPerMonth.push({ month: label, donations: count });
    }
    const totalNeeded = requests.reduce((s, r) => s + r.unitsNeeded, 0);
    const totalFulfilled = requests.reduce((s, r) => s + r.unitsFulfilled, 0);
    const fulfilmentRate = totalNeeded ? Math.round((totalFulfilled / totalNeeded) * 100) : 0;
    res.json({
      unitsByGroup,
      donationsPerMonth,
      fulfilmentRate,
      totalRequests: requests.length,
      totalUnits: units.length,
      totalDonations: appointments.length,
      openCritical: requests.filter((r) => r.urgency === 'critical' && ['open', 'partially-fulfilled'].includes(r.status)).length,
      openRequests: requests.filter((r) => ['open', 'partially-fulfilled'].includes(r.status)).length
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;

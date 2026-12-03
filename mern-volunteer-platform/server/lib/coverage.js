const Signup = require('../models/Signup');

// Coverage for one shift: how many of its seats are confirmed, which of
// its required skills are covered by confirmed volunteers, and whether
// the shift is at risk (under half full, or a required skill uncovered).
async function shiftCoverage(shift) {
  const confirmed = await Signup.find({ shift: shift._id, status: 'confirmed' })
    .populate('volunteer', 'skills name');
  const waitlisted = await Signup.countDocuments({ shift: shift._id, status: 'waitlisted' });
  const coveredSkills = [];
  const missingSkills = [];
  for (const skill of shift.requiredSkills || []) {
    const covered = confirmed.some((s) => (s.volunteer?.skills || []).includes(skill));
    (covered ? coveredSkills : missingSkills).push(skill);
  }
  const confirmedCount = confirmed.length;
  const coveragePct = shift.capacity ? Math.round((confirmedCount / shift.capacity) * 100) : 0;
  const atRisk = shift.status === 'scheduled' && (coveragePct < 50 || missingSkills.length > 0);
  return {
    confirmed: confirmedCount,
    waitlisted,
    capacity: shift.capacity,
    coveragePct,
    coveredSkills,
    missingSkills,
    atRisk
  };
}

async function withCoverage(shifts) {
  return Promise.all(shifts.map(async (shift) => {
    const s = shift.toObject ? shift.toObject() : shift;
    s.coverage = await shiftCoverage(shift);
    return s;
  }));
}

module.exports = { shiftCoverage, withCoverage };

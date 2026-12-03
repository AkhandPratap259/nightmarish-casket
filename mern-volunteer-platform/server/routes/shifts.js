const express = require('express');
const Shift = require('../models/Shift');
const Signup = require('../models/Signup');
const Opportunity = require('../models/Opportunity');
const HoursEntry = require('../models/HoursEntry');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { shiftCoverage, withCoverage } = require('../lib/coverage');

const router = express.Router();

function emit(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

async function isOrganiserOf(req, opportunityId) {
  const opp = await Opportunity.findById(opportunityId);
  if (!opp) return null;
  if (opp.organiser.toString() !== req.user.id && req.user.role !== 'admin') return null;
  return opp;
}

// List shifts for an opportunity, with coverage.
router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.opportunity) filter.opportunity = req.query.opportunity;
  if (req.query.status) filter.status = req.query.status;
  const shifts = await Shift.find(filter).sort({ startsAt: 1 })
    .populate('opportunity', 'title cause location');
  res.json(await withCoverage(shifts));
});

router.get('/:id', async (req, res) => {
  const shift = await Shift.findById(req.params.id)
    .populate('opportunity', 'title cause location neighbourhood organiser');
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const out = shift.toObject();
  out.coverage = await shiftCoverage(shift);
  out.signups = await Signup.find({ shift: shift._id, status: { $ne: 'cancelled' } })
    .populate('volunteer', 'name skills neighbourhood ratingAvg')
    .sort({ status: 1, waitlistPosition: 1, createdAt: 1 });
  res.json(out);
});

router.post('/', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const { opportunity, startsAt, endsAt, capacity, requiredSkills, notes } = req.body || {};
  const opp = await isOrganiserOf(req, opportunity);
  if (!opp) return res.status(403).json({ message: 'Only the organiser can add shifts here' });
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return res.status(400).json({ message: 'A shift needs a valid start before its end' });
  }
  if (!Number.isFinite(Number(capacity)) || Number(capacity) < 1) {
    return res.status(400).json({ message: 'Capacity must be at least 1' });
  }
  const shift = await Shift.create({
    opportunity: opp._id,
    startsAt: start,
    endsAt: end,
    capacity: Number(capacity),
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    notes: notes || ''
  });
  emit(req, 'shift-updated', { opportunity: opp._id, shift: shift._id });
  res.status(201).json(shift);
});

// Sign up for a shift. Capacity is enforced by counting confirmed
// signups at write time; a full shift puts the volunteer on the waitlist
// instead of failing. Overlapping confirmed shifts are refused (409).
router.post('/:id/signup', auth, requireRole('volunteer', 'organiser', 'admin'), async (req, res) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  if (shift.status !== 'scheduled') {
    return res.status(409).json({ message: 'This shift is no longer open for sign-ups' });
  }
  if (shift.startsAt <= new Date()) {
    return res.status(409).json({ message: 'This shift has already started' });
  }
  const existing = await Signup.findOne({ shift: shift._id, volunteer: req.user.id });
  if (existing && existing.status !== 'cancelled') {
    return res.status(409).json({ message: 'You are already signed up for this shift' });
  }
  // Overlap guard: no two confirmed shifts at the same time.
  const myConfirmed = await Signup.find({ volunteer: req.user.id, status: 'confirmed' })
    .populate('shift', 'startsAt endsAt status');
  const clash = myConfirmed.find((s) => s.shift && s.shift.status === 'scheduled'
    && s.shift.startsAt < shift.endsAt && shift.startsAt < s.shift.endsAt);
  if (clash) {
    return res.status(409).json({ message: 'This shift overlaps with another shift you are confirmed for' });
  }
  const confirmedCount = await Signup.countDocuments({ shift: shift._id, status: 'confirmed' });
  let status = 'confirmed';
  let waitlistPosition = 0;
  if (confirmedCount >= shift.capacity) {
    status = 'waitlisted';
    const last = await Signup.findOne({ shift: shift._id, status: 'waitlisted' })
      .sort({ waitlistPosition: -1 });
    waitlistPosition = (last?.waitlistPosition || 0) + 1;
  }
  const signup = existing
    ? await Signup.findByIdAndUpdate(existing._id, { status, waitlistPosition }, { new: true })
    : await Signup.create({ shift: shift._id, volunteer: req.user.id, status, waitlistPosition });
  emit(req, 'shift-updated', { shift: shift._id, opportunity: shift.opportunity });
  res.status(201).json(signup);
});

// Cancel my sign-up. A confirmed cancellation auto-promotes the first
// waitlisted volunteer into the freed seat.
router.post('/:id/cancel-signup', auth, async (req, res) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const signup = await Signup.findOne({ shift: shift._id, volunteer: req.user.id });
  if (!signup || signup.status === 'cancelled') {
    return res.status(404).json({ message: 'No active sign-up found for this shift' });
  }
  const wasConfirmed = signup.status === 'confirmed';
  signup.status = 'cancelled';
  await signup.save();
  let promoted = null;
  if (wasConfirmed) {
    promoted = await Signup.findOneAndUpdate(
      { shift: shift._id, status: 'waitlisted' },
      { status: 'confirmed', waitlistPosition: 0 },
      { sort: { waitlistPosition: 1, createdAt: 1 }, new: true }
    );
  }
  emit(req, 'shift-updated', { shift: shift._id, opportunity: shift.opportunity });
  res.json({ message: 'Sign-up cancelled', promoted: promoted ? promoted.volunteer : null });
});

// Organiser completes a shift: mark attendance, credit verified hours
// (shift length in hours) and update each volunteer's reliability record.
router.post('/:id/complete', auth, async (req, res) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const opp = await isOrganiserOf(req, shift.opportunity);
  if (!opp) return res.status(403).json({ message: 'Only the organiser can complete this shift' });
  if (shift.status !== 'scheduled') {
    return res.status(409).json({ message: 'This shift is already closed' });
  }
  const { attended = [], noShow = [] } = req.body || {};
  const hours = Math.max(0, (shift.endsAt - shift.startsAt) / 3600000);
  const confirmed = await Signup.find({ shift: shift._id, status: 'confirmed' });
  for (const signup of confirmed) {
    const id = signup.volunteer.toString();
    if (attended.includes(id)) {
      signup.status = 'attended';
      await signup.save();
      await HoursEntry.create({
        volunteer: signup.volunteer, shift: shift._id, opportunity: shift.opportunity,
        hours, verifiedBy: req.user.id, note: 'Verified attendance'
      });
      await User.findByIdAndUpdate(signup.volunteer, {
        $inc: { hoursVerified: hours, shiftsAttended: 1 }
      });
    } else if (noShow.includes(id)) {
      signup.status = 'no-show';
      await signup.save();
      await User.findByIdAndUpdate(signup.volunteer, { $inc: { shiftsNoShow: 1 } });
    }
    // Unmarked confirmed volunteers stay 'confirmed' and are left out of
    // the hours ledger — the organiser can complete the shift again only
    // after reopening, so nothing is silently credited.
  }
  shift.status = 'completed';
  await shift.save();
  emit(req, 'shift-updated', { shift: shift._id, opportunity: shift.opportunity });
  res.json({ message: 'Shift completed', hoursEach: hours, attended: attended.length, noShow: noShow.length });
});

router.post('/:id/cancel', auth, async (req, res) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const opp = await isOrganiserOf(req, shift.opportunity);
  if (!opp) return res.status(403).json({ message: 'Only the organiser can cancel this shift' });
  if (shift.status !== 'scheduled') {
    return res.status(409).json({ message: 'This shift is already closed' });
  }
  shift.status = 'cancelled';
  await shift.save();
  await Signup.updateMany(
    { shift: shift._id, status: { $in: ['confirmed', 'waitlisted'] } },
    { status: 'cancelled' }
  );
  emit(req, 'shift-updated', { shift: shift._id, opportunity: shift.opportunity });
  res.json({ message: 'Shift cancelled and all sign-ups released' });
});

router.delete('/:id', auth, async (req, res) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return res.status(404).json({ message: 'Shift not found' });
  const opp = await isOrganiserOf(req, shift.opportunity);
  if (!opp) return res.status(403).json({ message: 'Only the organiser can remove this shift' });
  const booked = await Signup.countDocuments({
    shift: shift._id, status: { $in: ['confirmed', 'waitlisted', 'attended'] }
  });
  if (booked) return res.status(409).json({ message: 'Cannot remove a shift with signed-up volunteers' });
  await shift.deleteOne();
  res.json({ message: 'Shift removed' });
});

module.exports = router;

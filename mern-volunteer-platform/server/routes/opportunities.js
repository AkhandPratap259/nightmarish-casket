const express = require('express');
const Opportunity = require('../models/Opportunity');
const Shift = require('../models/Shift');
const Signup = require('../models/Signup');
const { auth, requireRole } = require('../middleware/auth');
const { withCoverage } = require('../lib/coverage');

const router = express.Router();

// Public list with cause / search filters and sorting. Sorts: newest,
// soonest (by next upcoming shift), most-needed (lowest coverage first).
router.get('/', async (req, res) => {
  const { cause, search, sort } = req.query;
  const filter = {};
  if (cause) filter.cause = cause;
  if (search) {
    filter.$or = [
      { title: new RegExp(search, 'i') },
      { description: new RegExp(search, 'i') },
      { location: new RegExp(search, 'i') }
    ];
  }
  const opps = await Opportunity.find(filter)
    .populate('organiser', 'name neighbourhood')
    .sort({ createdAt: -1 })
    .lean();
  const withShifts = await Promise.all(opps.map(async (opp) => {
    const shifts = await Shift.find({ opportunity: opp._id, status: 'scheduled' })
      .sort({ startsAt: 1 })
      .lean();
    opp.shifts = await withCoverage(shifts);
    opp.nextShift = opp.shifts[0] || null;
    opp.openSeats = opp.shifts.reduce((n, s) => n + Math.max(0, s.capacity - s.coverage.confirmed), 0);
    opp.lowestCoverage = opp.shifts.length
      ? Math.min(...opp.shifts.map((s) => s.coverage.coveragePct))
      : 100;
    return opp;
  }));
  if (sort === 'soonest') {
    withShifts.sort((a, b) => {
      const at = a.nextShift ? new Date(a.nextShift.startsAt) : Infinity;
      const bt = b.nextShift ? new Date(b.nextShift.startsAt) : Infinity;
      return at - bt;
    });
  } else if (sort === 'most-needed') {
    withShifts.sort((a, b) => a.lowestCoverage - b.lowestCoverage);
  }
  res.json(withShifts);
});

router.get('/:id', async (req, res) => {
  const opp = await Opportunity.findById(req.params.id)
    .populate('organiser', 'name bio neighbourhood ratingAvg ratingCount');
  if (!opp) return res.status(404).json({ message: 'Opportunity not found' });
  const shifts = await Shift.find({ opportunity: opp._id }).sort({ startsAt: 1 });
  const out = opp.toObject();
  out.shifts = await withCoverage(shifts);
  res.json(out);
});

router.post('/', auth, requireRole('organiser', 'admin'), async (req, res) => {
  const { title, cause, description, location, neighbourhood, skillsNeeded, commitment, hue } = req.body || {};
  if (!title || !cause || !description || !location) {
    return res.status(400).json({ message: 'Title, cause, description and location are required' });
  }
  const opp = await Opportunity.create({
    title: title.trim(),
    cause,
    description: description.trim(),
    organiser: req.user.id,
    location: location.trim(),
    neighbourhood: neighbourhood || '',
    skillsNeeded: Array.isArray(skillsNeeded) ? skillsNeeded : [],
    commitment: commitment || '',
    hue: Number.isFinite(Number(hue)) ? Number(hue) : 90
  });
  res.status(201).json(opp);
});

router.patch('/:id', auth, async (req, res) => {
  const opp = await Opportunity.findById(req.params.id);
  if (!opp) return res.status(404).json({ message: 'Opportunity not found' });
  if (opp.organiser.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the organiser can edit this opportunity' });
  }
  const { title, description, location, neighbourhood, skillsNeeded, commitment, status } = req.body || {};
  if (title !== undefined) opp.title = title.trim();
  if (description !== undefined) opp.description = description.trim();
  if (location !== undefined) opp.location = location.trim();
  if (neighbourhood !== undefined) opp.neighbourhood = neighbourhood;
  if (Array.isArray(skillsNeeded)) opp.skillsNeeded = skillsNeeded;
  if (commitment !== undefined) opp.commitment = commitment;
  if (['open', 'closed'].includes(status)) opp.status = status;
  await opp.save();
  res.json(opp);
});

router.delete('/:id', auth, async (req, res) => {
  const opp = await Opportunity.findById(req.params.id);
  if (!opp) return res.status(404).json({ message: 'Opportunity not found' });
  if (opp.organiser.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the organiser can remove this opportunity' });
  }
  const booked = await Signup.countDocuments({
    shift: { $in: await Shift.find({ opportunity: opp._id }).distinct('_id') },
    status: { $in: ['confirmed', 'waitlisted', 'attended'] }
  });
  if (booked) {
    return res.status(409).json({ message: 'Cannot remove an opportunity with signed-up volunteers' });
  }
  await Shift.deleteMany({ opportunity: opp._id });
  await opp.deleteOne();
  res.json({ message: 'Opportunity removed' });
});

module.exports = router;

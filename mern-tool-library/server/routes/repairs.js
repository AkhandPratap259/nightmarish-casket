const express = require('express');
const Repair = require('../models/Repair');
const Tool = require('../models/Tool');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { repairMatch } = require('../lib/match');
const { trustScore } = require('../lib/trust');
const Loan = require('../models/Loan');
const router = express.Router();

router.get('/', auth, async (req, res) => {
  const { status, scope } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (scope === 'mine') filter.owner = req.user.id;
  else if (scope === 'assigned') filter.repairer = req.user.id;
  const repairs = await Repair.find(filter).populate('owner', 'name').populate('repairer', 'name skills').sort({ createdAt: -1 });
  res.json(repairs);
});
router.post('/', auth, async (req, res) => {
  const { itemName, category, issue, skillNeeded } = req.body || {};
  if (!itemName || !category || !issue) return res.status(400).json({ message: 'Item, category and the fault are required' });
  // Suggest the best repairer right now, with the score explained.
  const repairers = await User.find({ role: 'repairer' });
  let best = null;
  for (const r of repairers) {
    const openJobs = await Repair.countDocuments({ repairer: r._id, status: { $in: ['diagnosed', 'repairing'] } });
    const loans = await Loan.find({ borrower: r._id });
    // Same trust inputs as the dashboard: lent tools count, so the match
    // score and the trust board agree for the same repairer.
    const lentTools = await Tool.countDocuments({ owner: r._id });
    const trust = trustScore({ loans, lentTools, repairsFixed: await Repair.countDocuments({ repairer: r._id, status: 'fixed' }) }).score;
    const m = repairMatch(r, { skillNeeded: skillNeeded || category, openJobs, trust });
    if (!best || m.score > best.match.score) best = { repairer: r, match: m };
  }
  const repair = await Repair.create({ itemName: itemName.trim(), category, issue, skillNeeded: skillNeeded || category, owner: req.user.id, matchScore: best ? best.match.score : 0 });
  res.status(201).json({ repair, suggestedRepairer: best ? { id: best.repairer._id, name: best.repairer.name, match: best.match } : null });
});
router.patch('/:id/claim', auth, async (req, res) => {
  if (req.user.role !== 'repairer' && req.user.role !== 'admin') return res.status(403).json({ message: 'Only a repairer claims jobs' });
  const repair = await Repair.findById(req.params.id);
  if (!repair) return res.status(404).json({ message: 'Repair job not found' });
  if (repair.status !== 'queued' && repair.status !== 'diagnosed') return res.status(409).json({ message: `This job is already ${repair.status}` });
  repair.repairer = req.user.id;
  repair.status = 'repairing';
  await repair.save();
  res.json(repair);
});
router.patch('/:id/complete', auth, async (req, res) => {
  const { outcome, notes } = req.body || {};
  const repair = await Repair.findById(req.params.id);
  if (!repair) return res.status(404).json({ message: 'Repair job not found' });
  if (String(repair.repairer) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the assigned repairer completes this job' });
  if (!['repairing', 'diagnosed'].includes(repair.status)) return res.status(409).json({ message: `A ${repair.status} job cannot be completed` });
  if (!['fixed', 'unfixable'].includes(outcome)) return res.status(400).json({ message: 'Outcome must be fixed or unfixable' });
  repair.status = outcome;
  repair.outcome = notes || outcome;
  await repair.save();
  req.app.get('io')?.to('toolshed').emit('repair:done', { id: repair._id, item: repair.itemName, outcome });
  res.json(repair);
});
module.exports = router;

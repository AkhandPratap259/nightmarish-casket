const express = require('express');
const Tool = require('../models/Tool');
const Loan = require('../models/Loan');
const { auth } = require('../middleware/auth');
const { trustScore } = require('../lib/trust');
const router = express.Router();
const CATEGORIES = ['Power Tools', 'Garden', 'Kitchen', 'DIY', 'Electronics', 'Sewing', 'Cleaning', 'Outdoor'];

router.get('/', async (req, res) => {
  const { category, q, status } = req.query;
  const filter = {};
  if (category && CATEGORIES.includes(category)) filter.category = category;
  if (status) filter.status = status;
  if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { description: new RegExp(q, 'i') }, { tags: new RegExp(q, 'i') }];
  const tools = await Tool.find(filter).populate('owner', 'name role').sort({ borrowCount: -1, createdAt: -1 });
  res.json(tools);
});
router.get('/:id', async (req, res) => {
  const tool = await Tool.findById(req.params.id).populate('owner', 'name role neighbourhood');
  if (!tool) return res.status(404).json({ message: 'Tool not found' });
  const loans = await Loan.find({ tool: tool._id });
  const lent = await Tool.countDocuments({ owner: tool.owner._id });
  const trust = trustScore({ loans: await Loan.find({ borrower: tool.owner._id }), lentTools: lent, repairsFixed: 0 });
  const active = await Loan.find({ tool: tool._id, status: { $in: ['requested', 'approved', 'out', 'overdue'] } })
    .populate('borrower', 'name').sort({ startDate: 1 });
  res.json({ tool, ownerTrust: trust, activeLoans: active });
});
router.post('/', auth, async (req, res) => {
  if (!['lender', 'admin'].includes(req.user.role)) return res.status(403).json({ message: 'Only lenders list tools' });
  const { name, category, description, condition, deposit, zone, x, y, tags } = req.body || {};
  if (!name || !category) return res.status(400).json({ message: 'Name and category are required' });
  if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Unknown category' });
  const tool = await Tool.create({ name: name.trim(), category, description: description || '', condition: condition || 'good', deposit: Number(deposit) || 0, zone: zone || category, x: Number(x) ?? 50, y: Number(y) ?? 50, tags: Array.isArray(tags) ? tags : [], owner: req.user.id });
  req.app.get('io')?.to('toolshed').emit('tool:listed', { id: tool._id, name: tool.name });
  res.status(201).json(tool);
});
router.patch('/:id', auth, async (req, res) => {
  const tool = await Tool.findById(req.params.id);
  if (!tool) return res.status(404).json({ message: 'Tool not found' });
  if (String(tool.owner) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the owner can edit this tool' });
  const { status, condition, description, deposit } = req.body || {};
  if (status) {
    if (!['available', 'maintenance', 'retired'].includes(status)) return res.status(400).json({ message: 'Status cannot be set to borrowed directly — borrow it through a loan' });
    tool.status = status;
  }
  if (condition) tool.condition = condition;
  if (description !== undefined) tool.description = description;
  if (deposit !== undefined) tool.deposit = Number(deposit) || 0;
  await tool.save();
  res.json(tool);
});
module.exports = router;

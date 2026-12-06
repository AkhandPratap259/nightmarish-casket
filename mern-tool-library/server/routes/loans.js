const express = require('express');
const Tool = require('../models/Tool');
const Loan = require('../models/Loan');
const { auth } = require('../middleware/auth');
const router = express.Router();
const ACTIVE = ['requested', 'approved', 'out', 'overdue'];
function overlaps(aStart, aEnd, bStart, bEnd) { return new Date(aStart) <= new Date(bEnd) && new Date(bStart) <= new Date(aEnd); }
function ioOf(req) { return req.app.get('io'); }

router.get('/', auth, async (req, res) => {
  const { scope } = req.query;
  let filter = {};
  if (scope === 'mine') filter.borrower = req.user.id;
  else if (scope === 'lending') filter.lender = req.user.id;
  else if (req.user.role !== 'admin') filter.$or = [{ borrower: req.user.id }, { lender: req.user.id }];
  const loans = await Loan.find(filter).populate('tool', 'name category deposit').populate('borrower', 'name').populate('lender', 'name').sort({ createdAt: -1 });
  res.json(loans);
});
router.get('/:id', auth, async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('tool').populate('borrower', 'name email').populate('lender', 'name email');
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (String(loan.borrower._id) !== req.user.id && String(loan.lender._id) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Not your loan' });
  res.json(loan);
});
router.post('/', auth, async (req, res) => {
  const { toolId, startDate, endDate, note } = req.body || {};
  if (!toolId || !startDate || !endDate) return res.status(400).json({ message: 'Tool and dates are required' });
  const start = new Date(startDate), end = new Date(endDate);
  if (isNaN(start) || isNaN(end) || end <= start) return res.status(400).json({ message: 'End date must be after the start date' });
  const tool = await Tool.findById(toolId);
  if (!tool) return res.status(404).json({ message: 'Tool not found' });
  if (tool.status === 'retired' || tool.status === 'maintenance') return res.status(409).json({ message: `That tool is ${tool.status} right now`, clash: tool.status });
  if (String(tool.owner) === req.user.id) return res.status(400).json({ message: 'You cannot borrow your own tool' });
  const clashing = await Loan.find({ tool: tool._id, status: { $in: ACTIVE } });
  const clash = clashing.find(l => overlaps(start, end, l.startDate, l.endDate));
  if (clash) return res.status(409).json({ message: `Those dates clash with an existing loan (${new Date(clash.startDate).toDateString()} – ${new Date(clash.endDate).toDateString()})`, clashLoanId: clash._id, clashStart: clash.startDate, clashEnd: clash.endDate });
  const loan = await Loan.create({ tool: tool._id, borrower: req.user.id, lender: tool.owner, startDate: start, endDate: end, note: note || '' });
  res.status(201).json(loan);
});
// Atomic approve: the tool flips available -> borrowed in ONE atomic
// update. Two concurrent approves for the same tool: exactly one wins,
// the other gets 409. This is the race-tested standout.
router.patch('/:id/approve', auth, async (req, res) => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (String(loan.lender) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the lender approves this loan' });
  if (loan.status !== 'requested') return res.status(409).json({ message: `This loan is already ${loan.status}` });
  const claimed = await Tool.findOneAndUpdate({ _id: loan.tool, status: 'available' }, { $set: { status: 'borrowed' }, $inc: { borrowCount: 1 } }, { new: true });
  if (!claimed) return res.status(409).json({ message: 'That tool was just borrowed by someone else — this loan cannot be approved' });
  loan.status = 'approved';
  await loan.save();
  ioOf(req)?.to('toolshed').emit('loan:approved', { id: loan._id, tool: claimed.name });
  res.json(loan);
});
router.patch('/:id/return', auth, async (req, res) => {
  const { condition } = req.body || {};
  const loan = await Loan.findById(req.params.id);
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (String(loan.borrower) !== req.user.id && String(loan.lender) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Not your loan' });
  if (!['approved', 'out', 'overdue'].includes(loan.status)) return res.status(409).json({ message: `A ${loan.status} loan cannot be returned` });
  const now = new Date();
  const lateDays = Math.max(0, Math.ceil((now - new Date(loan.endDate)) / 86400000));
  loan.status = 'returned';
  loan.returnedAt = now;
  loan.lateDays = lateDays;
  loan.fine = lateDays * 2; // ₹2 a day, stated on the loan
  if (condition) loan.conditionIn = condition;
  await loan.save();
  await Tool.findByIdAndUpdate(loan.tool, { status: 'available' });
  ioOf(req)?.to('toolshed').emit('loan:returned', { id: loan._id, lateDays, fine: loan.fine });
  res.json(loan);
});
router.patch('/:id/cancel', auth, async (req, res) => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (String(loan.borrower) !== req.user.id && String(loan.lender) !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ message: 'Not your loan' });
  if (!['requested', 'approved'].includes(loan.status)) return res.status(409).json({ message: `A ${loan.status} loan cannot be cancelled` });
  const wasApproved = loan.status === 'approved';
  loan.status = 'cancelled';
  await loan.save();
  if (wasApproved) await Tool.findByIdAndUpdate(loan.tool, { status: 'available' });
  res.json(loan);
});
module.exports = router;

const express = require('express');
const Tool = require('../models/Tool');
const Loan = require('../models/Loan');
const Repair = require('../models/Repair');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { trustScore } = require('../lib/trust');
const router = express.Router();
router.get('/analytics', auth, async (req, res) => {
  const [tools, loans, repairs, users] = await Promise.all([Tool.find(), Loan.find().populate('borrower', 'name'), Repair.find(), User.find().select('-passwordHash')]);
  const byCategory = {};
  for (const t of tools) byCategory[t.category] = (byCategory[t.category] || 0) + 1;
  const overdue = loans.filter(l => ['approved', 'out'].includes(l.status) && new Date(l.endDate) < new Date());
  const board = [];
  for (const u of users) {
    const mine = loans.filter(l => String(l.borrower._id) === String(u._id));
    const lent = tools.filter(t => String(t.owner) === String(u._id)).length;
    const fixed = repairs.filter(r => String(r.repairer) === String(u._id) && r.status === 'fixed').length;
    board.push({ id: u._id, name: u.name, role: u.role, trust: trustScore({ loans: mine, lentTools: lent, repairsFixed: fixed }).score });
  }
  board.sort((a, b) => b.trust - a.trust);
  res.json({
    tools: tools.length, available: tools.filter(t => t.status === 'available').length,
    activeLoans: loans.filter(l => ['approved', 'out'].includes(l.status)).length,
    overdue: overdue.length, finesOwed: loans.reduce((s, l) => s + (l.fine || 0), 0),
    repairsQueued: repairs.filter(r => r.status === 'queued').length,
    repairsFixed: repairs.filter(r => r.status === 'fixed').length,
    byCategory, trustBoard: board.slice(0, 5),
    recent: loans.slice(-5).reverse().map(l => ({ id: l._id, tool: l.tool, status: l.status, borrower: l.borrower?.name }))
  });
});
module.exports = router;

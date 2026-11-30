const express = require('express');
const { Copy, Loan } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');
const {
  LOAN_DAYS, MAX_ACTIVE_LOANS, addDays, loanView, fineForReturn,
  evaluateSeals, sweepReservations, promoteNext
} = require('../lib/library');

const router = express.Router();

// Borrow an available copy. Rules enforced server-side: at most 3 active
// loans, no overdue loan outstanding, and the copy must be free.
router.post('/', auth, async (req, res) => {
  const { bookId } = req.body || {};
  if (!bookId) return res.status(400).json({ message: 'bookId is required' });

  const active = await Loan.find({ member: req.user.id, returnedAt: null });
  if (active.length >= MAX_ACTIVE_LOANS) {
    return res.status(409).json({ message: `You already have ${MAX_ACTIVE_LOANS} books on loan — return one first` });
  }
  const overdue = active.some((l) => new Date() > new Date(l.dueAt));
  if (overdue) {
    return res.status(409).json({ message: 'You have an overdue book — return it before borrowing another' });
  }

  // A copy held for a ready reservation belongs to that member only.
  const copy = await Copy.findOne({ book: bookId, status: 'available' });
  if (!copy) return res.status(409).json({ message: 'No copy is on the shelf right now — join the reservation queue' });

  const now = new Date();
  copy.status = 'on-loan';
  await copy.save();
  const loan = await Loan.create({
    member: req.user.id, copy: copy._id, book: bookId,
    borrowedAt: now, dueAt: addDays(now, LOAN_DAYS)
  });
  const newSeals = await evaluateSeals(req.user.id);
  res.status(201).json({ loan: loanView(loan), newSeals });
});

// Return a copy. Fine is computed from the real dates; if a queue is
// waiting, the next member is promoted to a 48-hour pickup window.
router.post('/:id/return', auth, async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('book', 'title');
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  if (String(loan.member) !== req.user.id && req.user.role !== 'librarian') {
    return res.status(403).json({ message: 'Only the borrower or a librarian can return this book' });
  }
  if (loan.returnedAt) return res.status(409).json({ message: 'This book was already returned' });

  const now = new Date();
  loan.returnedAt = now;
  loan.fineAtReturn = fineForReturn(loan.dueAt, now);
  await loan.save();

  const copy = await Copy.findById(loan.copy);
  copy.status = 'available';
  await copy.save();

  await sweepReservations(loan.book);
  const promoted = await promoteNext(loan.book);
  const newSeals = await evaluateSeals(loan.member);
  res.json({
    loan: loanView(loan),
    fine: loan.fineAtReturn,
    promoted: promoted ? { reservationId: promoted._id, member: promoted.member } : null,
    newSeals
  });
});

// My loans, with server-computed status and fine on each row.
router.get('/mine', auth, async (req, res) => {
  const loans = await Loan.find({ member: req.user.id })
    .sort({ borrowedAt: -1 })
    .populate('book', 'title author coverColor motif genre')
    .populate('copy', 'code')
    .lean();
  res.json(loans.map((l) => loanView(l)));
});

// Librarian: every loan, filterable by status.
router.get('/', auth, requireRole('librarian'), async (req, res) => {
  const { status } = req.query;
  const loans = await Loan.find({})
    .sort({ borrowedAt: -1 })
    .populate('book', 'title author')
    .populate('copy', 'code')
    .populate('member', 'name email')
    .lean();
  const viewed = loans.map((l) => loanView(l));
  res.json(status ? viewed.filter((l) => l.status === status) : viewed);
});

module.exports = router;

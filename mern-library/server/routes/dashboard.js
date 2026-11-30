const express = require('express');
const { User, Book, Copy, Loan, Reservation, Seal } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');
const { loanView, sweepReservations, SEALS } = require('../lib/library');

const router = express.Router();

// Member dashboard: live counts plus a borrowing timeline (the spine).
router.get('/member', auth, async (req, res) => {
  await sweepReservations();
  const loans = await Loan.find({ member: req.user.id })
    .sort({ borrowedAt: -1 })
    .populate('book', 'title author coverColor motif genre')
    .populate('copy', 'code')
    .lean();
  const viewed = loans.map((l) => loanView(l));
  const active = viewed.filter((l) => l.status === 'active' || l.status === 'due-soon');
  const overdue = viewed.filter((l) => l.status === 'overdue');
  const finesDue = viewed.reduce((sum, l) => sum + (l.status === 'overdue' ? l.fine : 0), 0);
  const returned = viewed.filter((l) => l.status === 'returned');
  const seals = await Seal.find({ member: req.user.id }).lean();
  const reservations = await Reservation.find({
    member: req.user.id, status: { $in: ['queued', 'ready'] }
  }).populate('book', 'title author coverColor motif').lean();

  // Timeline spine: borrows, returns, reservations, seals — newest first.
  const events = [];
  for (const l of viewed) {
    events.push({
      kind: 'borrowed', at: l.borrowedAt, title: l.book.title,
      text: `Borrowed ${l.book.title} — due ${new Date(l.dueAt).toLocaleDateString('en-GB')}`
    });
    if (l.returnedAt) {
      events.push({
        kind: 'returned', at: l.returnedAt, title: l.book.title,
        text: `Returned ${l.book.title}${l.fineAtReturn ? ` — fine ₹${l.fineAtReturn}` : ' — on time'}`
      });
    }
  }
  for (const r of reservations) {
    events.push({
      kind: 'reserved', at: r.createdAt, title: r.book.title,
      text: r.status === 'ready'
        ? `${r.book.title} is ready — collect within 48 hours`
        : `Joined the queue for ${r.book.title}`
    });
  }
  for (const s of seals) {
    const def = SEALS.find((d) => d.id === s.sealId);
    events.push({
      kind: 'seal', at: s.awardedAt, title: def ? def.name : s.sealId,
      text: def ? `Earned the ${def.name} seal — ${def.text}` : 'Seal earned'
    });
  }
  events.sort((a, b) => new Date(b.at) - new Date(a.at));

  res.json({
    stats: {
      activeLoans: active.length,
      overdue: overdue.length,
      finesDue,
      returnedCount: returned.length,
      sealsEarned: seals.length,
      sealsTotal: SEALS.length,
      queueCount: reservations.length
    },
    activeLoans: active,
    overdue,
    reservations,
    timeline: events.slice(0, 30)
  });
});

// Librarian overview: live counts, overdue list, today's due, queues.
router.get('/admin', auth, requireRole('librarian'), async (req, res) => {
  await sweepReservations();
  const [bookCount, copyCount, memberCount] = await Promise.all([
    Book.countDocuments(),
    Copy.countDocuments(),
    User.countDocuments({ role: 'member' })
  ]);
  const loans = await Loan.find({})
    .sort({ borrowedAt: -1 })
    .populate('book', 'title author')
    .populate('copy', 'code')
    .populate('member', 'name email')
    .lean();
  const viewed = loans.map((l) => loanView(l));
  const active = viewed.filter((l) => l.status === 'active' || l.status === 'due-soon');
  const overdue = viewed.filter((l) => l.status === 'overdue');
  const today = new Date();
  const dueToday = viewed.filter((l) =>
    (l.status === 'active' || l.status === 'due-soon') &&
    new Date(l.dueAt).toDateString() === today.toDateString()
  );
  const queues = await Reservation.find({ status: { $in: ['queued', 'ready'] } })
    .sort({ createdAt: 1 })
    .populate('book', 'title author')
    .populate('member', 'name')
    .lean();
  res.json({
    stats: {
      books: bookCount, copies: copyCount, members: memberCount,
      activeLoans: active.length, overdue: overdue.length,
      finesOutstanding: overdue.reduce((s, l) => s + l.fine, 0),
      queueTotal: queues.length
    },
    overdue,
    dueToday,
    queues,
    recent: viewed.slice(0, 10)
  });
});

module.exports = router;

// Shiori lending rules — the domain engine. Every fine, due date,
// queue position and seal is computed here from stored dates, never
// from a flag a client could set.
const { Copy, Loan, Reservation, Seal } = require('../models/models');

const LOAN_DAYS = 14; // standard loan period
const GRACE_DAYS = 2; // no fine inside the grace window
const FINE_PER_DAY = 5; // rupees per overdue day after grace
const FINE_CAP = 500; // rupees, per loan
const MAX_ACTIVE_LOANS = 3;
const PICKUP_HOURS = 48; // window to collect a ready reservation

const DAY = 24 * 60 * 60 * 1000;

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY);
}

function wholeDaysBetween(a, b) {
  return Math.floor((new Date(b) - new Date(a)) / DAY);
}

// --- Loan state ---------------------------------------------------------
// Derived from dates only: active, due-soon (<= 3 days left), overdue,
// returned. Fine accrues only after the grace window, capped per loan.
function loanView(loan, now = new Date()) {
  const due = new Date(loan.dueAt);
  const returned = loan.returnedAt ? new Date(loan.returnedAt) : null;
  const end = returned || now;
  const daysLate = Math.max(0, wholeDaysBetween(due, end) - GRACE_DAYS);
  const fine = returned
    ? loan.fineAtReturn || 0
    : Math.min(daysLate * FINE_PER_DAY, FINE_CAP);
  let status = 'active';
  if (returned) status = 'returned';
  else if (end > due) status = 'overdue';
  else if (wholeDaysBetween(now, due) <= 3) status = 'due-soon';
  return {
    _id: loan._id,
    member: loan.member,
    copy: loan.copy,
    book: loan.book,
    borrowedAt: loan.borrowedAt,
    dueAt: loan.dueAt,
    returnedAt: loan.returnedAt,
    status,
    daysLate: returned ? Math.max(0, wholeDaysBetween(due, returned) - GRACE_DAYS) : daysLate,
    fine
  };
}

function fineForReturn(dueAt, returnedAt) {
  const daysLate = Math.max(0, wholeDaysBetween(dueAt, returnedAt) - GRACE_DAYS);
  return Math.min(daysLate * FINE_PER_DAY, FINE_CAP);
}

// --- Reservation queue --------------------------------------------------
// Ready reservations expire after PICKUP_HOURS; expiry cascades to the
// next person in the queue. Call sweepReservations() at the start of
// every reservation/loan read or write so the queue is always current.
async function sweepReservations(bookId) {
  const now = new Date();
  const query = { status: 'ready', expiresAt: { $lte: now } };
  if (bookId) query.book = bookId;
  const expired = await Reservation.find(query).sort({ readyAt: 1 });
  for (const r of expired) {
    r.status = 'expired';
    await r.save();
    // Free the held copy back to the shelf.
    const held = await Copy.findOne({ book: r.book, status: 'reserved' });
    if (held) {
      held.status = 'available';
      await held.save();
    }
    await promoteNext(r.book);
  }
}

async function promoteNext(bookId) {
  const next = await Reservation.findOne({ book: bookId, status: 'queued' })
    .sort({ createdAt: 1 });
  if (!next) return null;
  const copy = await Copy.findOne({ book: bookId, status: 'available' });
  if (!copy) return null;
  next.status = 'ready';
  next.readyAt = new Date();
  next.expiresAt = addDays(new Date(), PICKUP_HOURS / 24);
  await next.save();
  copy.status = 'reserved';
  await copy.save();
  return next;
}

async function queuePosition(bookId, reservationId) {
  const ahead = await Reservation.countDocuments({
    book: bookId,
    status: { $in: ['queued', 'ready'] },
    createdAt: { $lt: (await Reservation.findById(reservationId)).createdAt }
  });
  return ahead + 1;
}

// --- Availability forecast ----------------------------------------------
// Earliest date a copy is expected back, from real active loans, plus
// how many people are waiting. Shown as an estimate, never a promise.
async function forecast(bookId) {
  const copies = await Copy.find({ book: bookId });
  const available = copies.filter((c) => c.status === 'available').length;
  const activeLoans = await Loan.find({ book: bookId, returnedAt: null })
    .sort({ dueAt: 1 })
    .lean();
  const queue = await Reservation.countDocuments({
    book: bookId,
    status: { $in: ['queued', 'ready'] }
  });
  const earliestReturn = activeLoans.length ? activeLoans[0].dueAt : null;
  return { total: copies.length, available, queue, earliestReturn };
}

// --- Seals (reading-challenge stamps) ------------------------------------
const SEALS = [
  {
    id: 'first-page',
    kanji: '初',
    name: 'First Page',
    text: 'Borrowed a first book from the shelf.'
  },
  {
    id: 'five-volumes',
    kanji: '五',
    name: 'Five Volumes',
    text: 'Returned five books to the shelf.'
  },
  {
    id: 'genre-traveller',
    kanji: '旅',
    name: 'Genre Traveller',
    text: 'Borrowed books from three different genres in thirty days.'
  },
  {
    id: 'promise-keeper',
    kanji: '守',
    name: 'Promise Keeper',
    text: 'Returned three books on or before their due date.'
  }
];

async function evaluateSeals(memberId) {
  const awarded = [];
  const have = new Set(
    (await Seal.find({ member: memberId }).lean()).map((s) => s.sealId)
  );
  const totalBorrowed = await Loan.countDocuments({ member: memberId });
  const totalReturned = await Loan.countDocuments({
    member: memberId,
    returnedAt: { $ne: null }
  });
  const onTime = await Loan.countDocuments({
    member: memberId,
    returnedAt: { $ne: null },
    $expr: { $lte: ['$returnedAt', '$dueAt'] }
  });
  const thirtyDaysAgo = addDays(new Date(), -30);
  const recent = await Loan.find({
    member: memberId,
    borrowedAt: { $gte: thirtyDaysAgo }
  }).populate('book', 'genre').lean();
  const genres = new Set(recent.map((l) => l.book && l.book.genre).filter(Boolean));

  const checks = {
    'first-page': totalBorrowed >= 1,
    'five-volumes': totalReturned >= 5,
    'genre-traveller': genres.size >= 3,
    'promise-keeper': onTime >= 3
  };
  for (const [id, ok] of Object.entries(checks)) {
    if (ok && !have.has(id)) {
      await Seal.create({ member: memberId, sealId: id });
      awarded.push(id);
    }
  }
  return awarded;
}

module.exports = {
  LOAN_DAYS,
  GRACE_DAYS,
  FINE_PER_DAY,
  FINE_CAP,
  MAX_ACTIVE_LOANS,
  PICKUP_HOURS,
  addDays,
  loanView,
  fineForReturn,
  sweepReservations,
  promoteNext,
  queuePosition,
  forecast,
  SEALS,
  evaluateSeals
};

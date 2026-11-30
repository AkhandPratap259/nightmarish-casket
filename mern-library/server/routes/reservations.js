const express = require('express');
const { Copy, Loan, Reservation } = require('../models/models');
const { auth } = require('../middleware/auth');
const {
  LOAN_DAYS, addDays, loanView, evaluateSeals,
  sweepReservations, queuePosition
} = require('../lib/library');

const router = express.Router();

// Join the queue for a book. One active reservation per member per book.
router.post('/', auth, async (req, res) => {
  const { bookId } = req.body || {};
  if (!bookId) return res.status(400).json({ message: 'bookId is required' });
  await sweepReservations(bookId);
  const existing = await Reservation.findOne({
    member: req.user.id, book: bookId, status: { $in: ['queued', 'ready'] }
  });
  if (existing) {
    return res.status(409).json({ message: 'You are already in the queue for this book' });
  }
  const alreadyOut = await Copy.countDocuments({ book: bookId, status: 'available' });
  if (alreadyOut > 0) {
    return res.status(409).json({ message: 'A copy is on the shelf — borrow it instead of reserving' });
  }
  const reservation = await Reservation.create({ member: req.user.id, book: bookId });
  const position = await queuePosition(bookId, reservation._id);
  res.status(201).json({ reservation, position });
});

// Pick up a ready reservation: it becomes a loan of the held copy.
router.post('/:id/pickup', auth, async (req, res) => {
  await sweepReservations();
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
  if (String(reservation.member) !== req.user.id) {
    return res.status(403).json({ message: 'This reservation belongs to another member' });
  }
  if (reservation.status === 'expired') {
    return res.status(409).json({ message: 'The 48-hour pickup window has passed — join the queue again' });
  }
  if (reservation.status !== 'ready') {
    return res.status(409).json({ message: 'This reservation is not ready for pickup yet' });
  }
  const copy = await Copy.findOne({ book: reservation.book, status: 'reserved' });
  if (!copy) return res.status(409).json({ message: 'The held copy is no longer available' });

  const active = await Loan.countDocuments({ member: req.user.id, returnedAt: null });
  if (active >= 3) {
    return res.status(409).json({ message: 'You already have 3 books on loan — return one first' });
  }
  const now = new Date();
  copy.status = 'on-loan';
  await copy.save();
  reservation.status = 'fulfilled';
  await reservation.save();
  const loan = await Loan.create({
    member: req.user.id, copy: copy._id, book: reservation.book,
    borrowedAt: now, dueAt: addDays(now, LOAN_DAYS)
  });
  const newSeals = await evaluateSeals(req.user.id);
  res.status(201).json({ loan: loanView(loan), newSeals });
});

router.delete('/:id', auth, async (req, res) => {
  const reservation = await Reservation.findById(req.params.id);
  if (!reservation) return res.status(404).json({ message: 'Reservation not found' });
  if (String(reservation.member) !== req.user.id) {
    return res.status(403).json({ message: 'This reservation belongs to another member' });
  }
  if (!['queued', 'ready'].includes(reservation.status)) {
    return res.status(409).json({ message: 'This reservation can no longer be cancelled' });
  }
  const wasReady = reservation.status === 'ready';
  reservation.status = 'cancelled';
  await reservation.save();
  if (wasReady) {
    const held = await Copy.findOne({ book: reservation.book, status: 'reserved' });
    if (held) { held.status = 'available'; await held.save(); }
    const { promoteNext } = require('../lib/library');
    await promoteNext(reservation.book);
  }
  res.json({ message: 'Reservation cancelled' });
});

router.get('/mine', auth, async (req, res) => {
  await sweepReservations();
  const list = await Reservation.find({ member: req.user.id })
    .sort({ createdAt: -1 })
    .populate('book', 'title author coverColor motif')
    .lean();
  const enriched = [];
  for (const r of list) {
    const position = ['queued', 'ready'].includes(r.status)
      ? await queuePosition(r.book._id, r._id)
      : null;
    enriched.push({ ...r, position });
  }
  res.json(enriched);
});

module.exports = router;

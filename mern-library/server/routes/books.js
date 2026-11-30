const express = require('express');
const { Book, Copy, Loan, Reservation } = require('../models/models');
const { auth, requireRole } = require('../middleware/auth');
const { forecast, sweepReservations } = require('../lib/library');

const router = express.Router();

router.get('/genres', async (req, res) => {
  const genres = await Book.distinct('genre');
  res.json(genres.sort());
});

// Catalogue: search, genre filter, availability filter, sort, pagination.
router.get('/', async (req, res) => {
  const { q, genre, available, sort = 'title', page = 1, limit = 12 } = req.query;
  const filter = {};
  if (genre) filter.genre = genre;
  if (q) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { author: rx }];
  }
  const sorts = {
    title: { title: 1 },
    author: { author: 1 },
    newest: { year: -1 },
    oldest: { year: 1 }
  };
  const total = await Book.countDocuments(filter);
  const books = await Book.find(filter)
    .sort(sorts[sort] || sorts.title)
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .lean();
  // Availability is computed from live copies, not stored on the book.
  const enriched = await Promise.all(books.map(async (b) => {
    const f = await forecast(b._id);
    return { ...b, available: f.available, totalCopies: f.total, queue: f.queue, earliestReturn: f.earliestReturn };
  }));
  const list = available === 'true' ? enriched.filter((b) => b.available > 0) : enriched;
  res.json({ books: list, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

router.get('/:id', async (req, res) => {
  await sweepReservations(req.params.id);
  const book = await Book.findById(req.params.id).lean();
  if (!book) return res.status(404).json({ message: 'Book not found' });
  const copies = await Copy.find({ book: book._id }).sort({ code: 1 }).lean();
  const f = await forecast(book._id);
  const queue = await Reservation.find({ book: book._id, status: { $in: ['queued', 'ready'] } })
    .sort({ createdAt: 1 })
    .populate('member', 'name')
    .lean();
  let myReservation = null;
  if (req.headers.authorization) {
    try {
      const jwt = require('jsonwebtoken');
      const token = req.headers.authorization.replace('Bearer ', '');
      const me = jwt.verify(token, process.env.JWT_SECRET || 'shiori-dev-secret-change-me');
      myReservation = queue.find((r) => String(r.member._id) === String(me.id)) || null;
    } catch (e) { /* unsigned visitors simply see no personal reservation */ }
  }
  res.json({
    ...book,
    copies,
    available: f.available,
    totalCopies: f.total,
    queueLength: f.queue,
    earliestReturn: f.earliestReturn,
    queue: queue.map((r) => ({ id: r._id, name: r.member.name, status: r.status, createdAt: r.createdAt })),
    myReservation: myReservation
      ? { id: myReservation._id, status: myReservation.status, expiresAt: myReservation.expiresAt }
      : null
  });
});

router.post('/', auth, requireRole('librarian'), async (req, res) => {
  const { title, author, year, genre, pages, language, description, coverColor, motif, copies } = req.body || {};
  if (!title || !author || !year || !genre || !pages) {
    return res.status(400).json({ message: 'Title, author, year, genre and pages are required' });
  }
  const book = await Book.create({
    title: title.trim(), author: author.trim(), year: Number(year),
    genre: genre.trim(), pages: Number(pages),
    language: (language || 'English').trim(),
    description: (description || '').trim(),
    coverColor: coverColor || '#2E4A6B', motif: motif || 'waves'
  });
  const n = Math.max(1, Math.min(10, Number(copies) || 1));
  const existing = await Copy.countDocuments();
  for (let i = 1; i <= n; i++) {
    await Copy.create({ book: book._id, code: `SH-${String(existing + i).padStart(4, '0')}`, status: 'available' });
  }
  res.status(201).json(book);
});

router.put('/:id', auth, requireRole('librarian'), async (req, res) => {
  const book = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
});

router.delete('/:id', auth, requireRole('librarian'), async (req, res) => {
  const active = await Loan.countDocuments({ book: req.params.id, returnedAt: null });
  if (active > 0) {
    return res.status(409).json({ message: 'Copies of this book are still on loan' });
  }
  await Copy.deleteMany({ book: req.params.id });
  await Reservation.deleteMany({ book: req.params.id, status: { $in: ['queued', 'ready'] } });
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json({ message: 'Book removed from the catalogue' });
});

module.exports = router;

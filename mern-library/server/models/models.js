const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'librarian'], default: 'member' },
  joinedAt: { type: Date, default: Date.now }
});

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  year: { type: Number, required: true },
  genre: { type: String, required: true, trim: true },
  pages: { type: Number, required: true },
  language: { type: String, default: 'English' },
  description: { type: String, default: '' },
  coverColor: { type: String, default: '#2E4A6B' },
  motif: { type: String, enum: ['waves', 'mountain', 'moon', 'fan', 'plum', 'crane'], default: 'waves' },
  createdAt: { type: Date, default: Date.now }
});

const copySchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  code: { type: String, required: true, unique: true },
  status: {
    type: String,
    enum: ['available', 'on-loan', 'reserved', 'maintenance'],
    default: 'available'
  },
  condition: { type: String, enum: ['new', 'good', 'worn'], default: 'good' }
});

const loanSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  copy: { type: mongoose.Schema.Types.ObjectId, ref: 'Copy', required: true },
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  borrowedAt: { type: Date, default: Date.now },
  dueAt: { type: Date, required: true },
  returnedAt: { type: Date, default: null },
  // Snapshot of the fine at return time (rupees). 0 while the loan is open.
  fineAtReturn: { type: Number, default: 0 }
});

const reservationSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  status: {
    type: String,
    enum: ['queued', 'ready', 'fulfilled', 'expired', 'cancelled'],
    default: 'queued'
  },
  createdAt: { type: Date, default: Date.now },
  readyAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null }
});

const sealSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sealId: { type: String, required: true },
  awardedAt: { type: Date, default: Date.now }
});
sealSchema.index({ member: 1, sealId: 1 }, { unique: true });

module.exports = {
  User: mongoose.model('User', userSchema),
  Book: mongoose.model('Book', bookSchema),
  Copy: mongoose.model('Copy', copySchema),
  Loan: mongoose.model('Loan', loanSchema),
  Reservation: mongoose.model('Reservation', reservationSchema),
  Seal: mongoose.model('Seal', sealSchema)
};

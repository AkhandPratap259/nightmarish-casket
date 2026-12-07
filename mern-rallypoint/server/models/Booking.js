const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  court: { type: mongoose.Schema.Types.ObjectId, ref: 'Court', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startHour: { type: Number, required: true, min: 7, max: 21 },
  players: { type: Number, default: 2, min: 1 },
  price: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['confirmed', 'cancelled', 'completed'], default: 'confirmed' },
  notes: { type: String, default: '' }
}, { timestamps: true });
// Atomic slot claim: only one confirmed booking per court, date and hour.
// A cancelled booking frees the slot again, so the unique index is partial.
bookingSchema.index({ court: 1, date: 1, startHour: 1 }, { unique: true, partialFilterExpression: { status: 'confirmed' } });
module.exports = mongoose.model('Booking', bookingSchema);

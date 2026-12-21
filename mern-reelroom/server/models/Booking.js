const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['reserved', 'checked-in', 'screening', 'completed', 'cancelled'], default: 'reserved' },
  note: { type: String, default: '' },
  scoreAtBooking: { type: Number, default: 0, min: 0, max: 100 },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
bookingSchema.index({ session: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Booking', bookingSchema);

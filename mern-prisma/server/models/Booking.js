const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['booked', 'shaped', 'annealing', 'ready', 'cancelled'], default: 'booked' },
  note: { type: String, default: '' },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
bookingSchema.index({ session: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Booking', bookingSchema);

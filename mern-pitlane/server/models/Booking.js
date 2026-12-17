const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  heat: { type: mongoose.Schema.Types.ObjectId, ref: 'Heat', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['booked', 'briefed', 'on-grid', 'completed', 'cancelled'], default: 'booked' },
  note: { type: String, default: '' },
  scoreAtBooking: { type: Number, default: 0, min: 0, max: 100 },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
bookingSchema.index({ heat: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Booking', bookingSchema);

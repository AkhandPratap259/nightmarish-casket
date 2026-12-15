const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  departure: { type: mongoose.Schema.Types.ObjectId, ref: 'Departure', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['booked', 'checked-in', 'boarded', 'arrived', 'cancelled'], default: 'booked' },
  berthType: { type: String, default: '' },
  note: { type: String, default: '' },
  scoreAtBooking: { type: Number, default: 0, min: 0, max: 100 },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
bookingSchema.index({ departure: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Booking', bookingSchema);

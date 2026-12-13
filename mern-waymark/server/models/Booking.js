const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  hike: { type: mongoose.Schema.Types.ObjectId, ref: 'Hike', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['booked', 'briefed', 'on-trail', 'completed', 'cancelled'], default: 'booked' },
  note: { type: String, default: '' },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
bookingSchema.index({ hike: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Booking', bookingSchema);

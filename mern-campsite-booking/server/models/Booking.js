const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pitchNo: { type: Number, required: true, min: 1 },
  from: { type: Date, required: true },
  to: { type: Date, required: true },
  nights: { type: Number, required: true, min: 1, max: 14 },
  guests: { type: Number, required: true, min: 1, max: 8 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['booked', 'checked-in', 'completed', 'cancelled'], default: 'booked' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);

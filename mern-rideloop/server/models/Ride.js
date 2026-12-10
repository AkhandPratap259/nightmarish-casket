const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  origin: { type: String, required: true, trim: true },
  destination: { type: String, required: true, trim: true },
  stops: [{ type: String, trim: true }],
  date: { type: Date, required: true },
  departureTime: { type: String, required: true, trim: true }, // "HH:MM"
  seatsTotal: { type: Number, required: true, min: 1, max: 8 },
  seatsLeft: { type: Number, required: true, min: 0, max: 8 },
  pricePerSeat: { type: Number, required: true, min: 0 },
  vehicle: { type: String, required: true, trim: true },
  distanceKm: { type: Number, required: true, min: 0 },
  co2PerSeatKg: { type: Number, required: true, min: 0 },
  recurring: { type: String, default: 'One-off', trim: true },
  description: { type: String, default: '' },
  status: { type: String, enum: ['open', 'cancelled'], default: 'open' },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });

// A seat claim is atomic: bookings.js decrements seatsLeft with a single
// findOneAndUpdate guarded by seatsLeft >= seats, so two concurrent
// requests for the last seat cannot both win.
rideSchema.methods.isFull = function () { return this.seatsLeft <= 0; };

module.exports = mongoose.model('Ride', rideSchema);

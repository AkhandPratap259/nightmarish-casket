const mongoose = require('mongoose');
const departureSchema = new mongoose.Schema({
  conductor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  trainName: { type: String, required: true, trim: true },
  fromCity: { type: String, required: true, trim: true },
  toCity: { type: String, required: true, trim: true },
  coachType: { type: String, enum: ['Sleeper', 'AC 3-Tier', 'AC 2-Tier', 'First'], default: 'Sleeper' },
  berthTypes: { type: [String], default: ['Lower', 'Middle', 'Upper'] },
  description: { type: String, default: '' },
  departsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 60, max: 2400 },
  berthsTotal: { type: Number, required: true, min: 1, max: 200 },
  berthsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Departure', departureSchema);

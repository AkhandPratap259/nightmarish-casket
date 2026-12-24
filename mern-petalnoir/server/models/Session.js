const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema({
  florist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  style: { type: String, enum: ['romantic', 'wild', 'minimal', 'ikebana'], default: 'romantic' },
  difficulty: { type: String, enum: ['newcomer', 'regular', 'pro'], default: 'newcomer' },
  description: { type: String, default: '' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 15, max: 600 },
  seatsTotal: { type: Number, required: true, min: 1, max: 60 },
  seatsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  freshnessIndex: { type: Number, required: true, min: 0, max: 100 },
  features: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Session', sessionSchema);

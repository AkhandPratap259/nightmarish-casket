const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema({
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  technique: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  city: { type: String, required: true, trim: true },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'All levels'], default: 'All levels' },
  palette: { type: [String], default: [] },
  stationsTotal: { type: Number, required: true, min: 1, max: 24 },
  stationsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  startsAt: { type: Date, required: true },
  durationMins: { type: Number, default: 120, min: 30, max: 480 },
  status: { type: String, enum: ['open', 'closed', 'cancelled'], default: 'open' }
}, { timestamps: true });
module.exports = mongoose.model('Session', sessionSchema);

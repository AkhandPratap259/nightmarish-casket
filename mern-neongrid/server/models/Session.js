const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema({
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  genre: { type: String, enum: ['racing', 'rhythm', 'puzzle', 'versus'], default: 'racing' },
  difficulty: { type: String, enum: ['newcomer', 'regular', 'pro'], default: 'newcomer' },
  description: { type: String, default: '' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 15, max: 600 },
  stationsTotal: { type: Number, required: true, min: 1, max: 60 },
  stationsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  cabinetIndex: { type: Number, required: true, min: 0, max: 100 },
  features: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Session', sessionSchema);

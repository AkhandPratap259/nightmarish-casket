const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema({
  printmaker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  technique: { type: String, enum: ['risograph', 'letterpress', 'screenprint', 'etching'], default: 'risograph' },
  difficulty: { type: String, enum: ['foundation', 'practice', 'masterclass'], default: 'foundation' },
  description: { type: String, default: '' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 15, max: 600 },
  bedsTotal: { type: Number, required: true, min: 1, max: 60 },
  bedsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  coverageIndex: { type: Number, required: true, min: 0, max: 100 },
  features: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Session', sessionSchema);

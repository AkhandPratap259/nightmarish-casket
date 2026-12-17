const mongoose = require('mongoose');
const heatSchema = new mongoose.Schema({
  marshal: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  kartClass: { type: String, enum: ['rookie', 'sprint', 'endurance', 'pro'], default: 'rookie' },
  difficulty: { type: String, enum: ['novice', 'club', 'elite'], default: 'novice' },
  description: { type: String, default: '' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 15, max: 600 },
  kartsTotal: { type: Number, required: true, min: 1, max: 60 },
  kartsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  gripIndex: { type: Number, required: true, min: 0, max: 100 },
  features: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Heat', heatSchema);

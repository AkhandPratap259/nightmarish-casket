const mongoose = require('mongoose');
const walkSchema = new mongoose.Schema({
  guide: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  habitat: { type: String, enum: ['rockpool', 'mangrove', 'estuary', 'reef-flat'], default: 'rockpool' },
  difficulty: { type: String, enum: ['gentle', 'moderate', 'strong'], default: 'gentle' },
  description: { type: String, default: '' },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 15, max: 600 },
  spotsTotal: { type: Number, required: true, min: 1, max: 60 },
  spotsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  tideHeightM: { type: Number, required: true, min: 0, max: 5 },
  speciesFocus: { type: [String], default: [] },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Walk', walkSchema);

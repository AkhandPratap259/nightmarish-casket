const mongoose = require('mongoose');
const hikeSchema = new mongoose.Schema({
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  terrain: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  city: { type: String, required: true, trim: true },
  difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'All levels'], default: 'All levels' },
  distanceKm: { type: Number, required: true, min: 0.5, max: 80 },
  elevationGainM: { type: Number, required: true, min: 0, max: 4000 },
  spotsTotal: { type: Number, required: true, min: 1, max: 40 },
  spotsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  startsAt: { type: Date, required: true },
  durationMins: { type: Number, default: 240, min: 30, max: 720 },
  status: { type: String, enum: ['open', 'closed', 'cancelled'], default: 'open' }
}, { timestamps: true });
module.exports = mongoose.model('Hike', hikeSchema);

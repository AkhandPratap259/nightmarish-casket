const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  locationName: { type: String, default: 'Home' },
  latitude: { type: Number, default: 28.6 },
  longitude: { type: Number, default: 77.2 },
  status: { type: String, enum: ['planned', 'completed', 'cancelled'], default: 'planned' },
  targets: [{ object: { type: mongoose.Schema.Types.ObjectId, ref: 'CelestialObject' }, notes: { type: String, default: '' } }],
  startedAt: Date,
  endedAt: Date
}, { timestamps: true });
module.exports = mongoose.model('Session', schema);

const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null },
  object: { type: mongoose.Schema.Types.ObjectId, ref: 'CelestialObject', required: true },
  date: { type: Date, required: true },
  seeing: { type: Number, min: 1, max: 5, default: 3 },
  transparency: { type: Number, min: 1, max: 5, default: 3 },
  rating: { type: Number, min: 1, max: 5, default: 4 },
  notes: { type: String, default: '' },
  equipmentUsed: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('ObservationLog', schema);

const mongoose = require('mongoose');
const farmSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  area: { type: String, required: true, trim: true },
  distanceKm: { type: Number, required: true, min: 0 },
  farming: { type: String, enum: ['organic', 'natural', 'conventional'], default: 'natural' },
  description: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
module.exports = mongoose.model('Farm', farmSchema);

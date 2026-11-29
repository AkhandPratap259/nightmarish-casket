const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  catalogueId: { type: String, required: true, unique: true, trim: true },
  type: { type: String, enum: ['planet', 'nebula', 'galaxy', 'cluster', 'star'], required: true },
  constellation: { type: String, required: true },
  magnitude: { type: Number, required: true },
  raHours: { type: Number, required: true, min: 0, max: 24 },
  decDeg: { type: Number, required: true, min: -90, max: 90 },
  bestMonth: { type: Number, required: true, min: 1, max: 12 },
  description: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'moderate', 'challenging'], default: 'moderate' }
}, { timestamps: true });
module.exports = mongoose.model('CelestialObject', schema);

const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema({
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  script: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  city: { type: String, required: true, trim: true },
  venue: { type: String, default: '' },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced', 'All levels'], default: 'All levels' },
  durationMinutes: { type: Number, required: true, min: 15, max: 480 },
  seatsTotal: { type: Number, required: true, min: 1, max: 60 },
  seatsLeft: { type: Number, required: true, min: 0 },
  priceInr: { type: Number, required: true, min: 0 },
  startsAt: { type: Date, required: true },
  materials: { type: String, default: 'Brush, ink and washi paper provided' },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' }
}, { timestamps: true });
module.exports = mongoose.model('Session', sessionSchema);

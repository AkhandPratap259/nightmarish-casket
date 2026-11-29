const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['telescope', 'eyepiece', 'mount', 'filter', 'camera'], required: true },
  apertureMm: Number,
  focalLengthMm: Number,
  notes: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Equipment', schema);

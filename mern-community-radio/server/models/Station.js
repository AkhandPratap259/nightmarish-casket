const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  callSign: { type: String, required: true, trim: true, uppercase: true, maxlength: 8 },
  frequency: { type: String, required: true, trim: true }, // e.g. "98.4 FM"
  city: { type: String, required: true, trim: true },
  tagline: { type: String, default: '' },
  format: { type: String, enum: ['Music', 'Talk', 'Community', 'Mixed'], default: 'Mixed' },
  colour: { type: String, default: '#33ff66' }, // station accent, used by the dial
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  onAir: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Station', stationSchema);

const mongoose = require('mongoose');
const courtSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  venue: { type: String, required: true, trim: true },
  sport: { type: String, enum: ['football5', 'basketball', 'badminton', 'tennis', 'cricket'], required: true },
  surface: { type: String, default: '' },
  pricePerHour: { type: Number, required: true, min: 0 },
  capacity: { type: Number, default: 10, min: 2 },
  indoor: { type: Boolean, default: false },
  area: { type: String, default: '' },
  description: { type: String, default: '' },
  tags: { type: [String], default: [] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
module.exports = mongoose.model('Court', courtSchema);

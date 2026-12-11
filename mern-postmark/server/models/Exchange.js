const mongoose = require('mongoose');
const exchangeSchema = new mongoose.Schema({
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  theme: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  region: { type: String, required: true, trim: true },
  language: { type: String, required: true, trim: true },
  slotsTotal: { type: Number, required: true, min: 1, max: 50 },
  slotsLeft: { type: Number, required: true, min: 0 },
  postageInr: { type: Number, required: true, min: 0 },
  closesAt: { type: Date, required: true },
  status: { type: String, enum: ['open', 'closed', 'cancelled'], default: 'open' }
}, { timestamps: true });
module.exports = mongoose.model('Exchange', exchangeSchema);

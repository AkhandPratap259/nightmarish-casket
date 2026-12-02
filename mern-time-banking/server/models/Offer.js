const mongoose = require('mongoose');
const { CATEGORIES, LOCATION_TYPES } = require('../lib/categories');

const offerSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, enum: CATEGORIES, required: true },
  description: { type: String, required: true, trim: true },
  // Hours the provider can give in total from this offer. Decreases as
  // exchanges complete; the offer closes automatically at 0.
  hoursAvailable: { type: Number, required: true, min: 0.5, max: 40 },
  locationType: { type: String, enum: LOCATION_TYPES, default: 'either' },
  neighbourhood: { type: String, default: '' },
  tags: [{ type: String }],
  status: { type: String, enum: ['open', 'paused', 'closed'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('Offer', offerSchema);

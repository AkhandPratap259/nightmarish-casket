const mongoose = require('mongoose');
const { CATEGORIES, LOCATION_TYPES, URGENCIES } = require('../lib/categories');

const requestSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, enum: CATEGORIES, required: true },
  description: { type: String, required: true, trim: true },
  hoursNeeded: { type: Number, required: true, min: 0.5, max: 40 },
  urgency: { type: String, enum: URGENCIES, default: 'normal' },
  preferredTime: { type: String, default: '' },
  locationType: { type: String, enum: LOCATION_TYPES, default: 'either' },
  neighbourhood: { type: String, default: '' },
  status: { type: String, enum: ['open', 'matched', 'fulfilled', 'cancelled'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('HelpRequest', requestSchema);

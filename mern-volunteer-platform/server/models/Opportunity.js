const mongoose = require('mongoose');
const { CAUSES } = require('../lib/causes');

const opportunitySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  cause: { type: String, enum: CAUSES.map((c) => c.key), required: true },
  description: { type: String, required: true },
  organiser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  location: { type: String, required: true, trim: true },
  neighbourhood: { type: String, default: '' },
  skillsNeeded: [{ type: String }],
  commitment: { type: String, default: '' },
  // Hue (0-360) tints the code-drawn SVG art for this opportunity card.
  hue: { type: Number, default: 90 },
  status: { type: String, enum: ['open', 'closed'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('Opportunity', opportunitySchema);

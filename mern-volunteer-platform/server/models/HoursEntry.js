const mongoose = require('mongoose');

// One row per volunteer per completed shift. Hours are verified by the
// organiser at completion time, so the impact ledger is earned, not
// self-reported.
const hoursEntrySchema = new mongoose.Schema({
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
  opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
  hours: { type: Number, required: true, min: 0 },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  note: { type: String, default: '' }
}, { timestamps: true });

hoursEntrySchema.index({ volunteer: 1, createdAt: -1 });
hoursEntrySchema.index({ shift: 1, volunteer: 1 }, { unique: true });

module.exports = mongoose.model('HoursEntry', hoursEntrySchema);

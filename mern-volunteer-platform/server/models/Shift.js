const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema({
  opportunity: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1 },
  requiredSkills: [{ type: String }],
  notes: { type: String, default: '' },
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' }
}, { timestamps: true });

shiftSchema.index({ opportunity: 1, startsAt: 1 });

module.exports = mongoose.model('Shift', shiftSchema);

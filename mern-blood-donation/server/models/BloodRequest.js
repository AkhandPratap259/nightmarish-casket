const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/compatibility');

const requestSchema = new mongoose.Schema({
  hospital: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  hospitalName: { type: String, required: true, trim: true },
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
  unitsNeeded: { type: Number, required: true, min: 1 },
  unitsFulfilled: { type: Number, default: 0, min: 0 },
  urgency: { type: String, enum: ['critical', 'urgent', 'routine'], default: 'routine' },
  status: { type: String, enum: ['open', 'partially-fulfilled', 'fulfilled', 'expired', 'cancelled'], default: 'open' },
  city: { type: String, required: true, trim: true },
  neededBy: { type: Date, required: true },
  notes: { type: String, trim: true, default: '' }
}, { timestamps: true });

// Derived: how long this request has been waiting, used by the urgency board.
requestSchema.virtual('ageHours').get(function () {
  return Math.floor((Date.now() - this.createdAt.getTime()) / 3600000);
});
requestSchema.set('toJSON', { virtuals: true });
requestSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('BloodRequest', requestSchema);

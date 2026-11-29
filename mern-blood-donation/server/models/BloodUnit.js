const mongoose = require('mongoose');
const { BLOOD_GROUPS, expiryDateFor } = require('../utils/compatibility');

const unitSchema = new mongoose.Schema({
  bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  collectedDate: { type: Date, required: true },
  expiryDate: { type: Date },
  status: { type: String, enum: ['available', 'reserved', 'used', 'expired'], default: 'available' },
  bankName: { type: String, required: true, trim: true },
  city: { type: String, trim: true }
}, { timestamps: true });

// A unit's shelf life is 42 days from collection — set automatically.
unitSchema.pre('save', function (next) {
  if (!this.expiryDate && this.collectedDate) this.expiryDate = expiryDateFor(this.collectedDate);
  next();
});

module.exports = mongoose.model('BloodUnit', unitSchema);

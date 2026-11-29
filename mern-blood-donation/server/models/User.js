const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/compatibility');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['donor', 'hospital', 'admin'], default: 'donor' },
  bloodGroup: { type: String, enum: BLOOD_GROUPS },
  city: { type: String, trim: true },
  phone: { type: String, trim: true },
  dateOfBirth: { type: Date },
  weightKg: { type: Number, min: 0 },
  haemoglobin: { type: Number, min: 0 },
  lastDonationDate: { type: Date },
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.methods.toPublic = function () {
  const o = this.toObject();
  delete o.passwordHash;
  return o;
};

module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'conductor', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  preferredBerth: { type: String, enum: ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper'], default: 'Lower' },
  preferredWindow: { type: String, enum: ['morning', 'afternoon', 'evening', 'late-night'], default: 'evening' },
  comfortMinutes: { type: Number, default: 720, min: 60, max: 2400 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    preferredBerth: this.preferredBerth, preferredWindow: this.preferredWindow,
    comfortMinutes: this.comfortMinutes, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

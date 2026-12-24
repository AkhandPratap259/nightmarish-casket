const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'florist', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  preferredStyle: { type: String, enum: ['romantic', 'wild', 'minimal', 'ikebana'], default: 'romantic' },
  skillLevel: { type: String, enum: ['newcomer', 'regular', 'pro'], default: 'regular' },
  comfortMinutes: { type: Number, default: 45, min: 15, max: 240 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    preferredStyle: this.preferredStyle, skillLevel: this.skillLevel,
    comfortMinutes: this.comfortMinutes, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'curator', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  preferredGenre: { type: String, enum: ['noir', 'documentary', 'animation', 'classic'], default: 'noir' },
  skillLevel: { type: String, enum: ['newcomer', 'regular', 'cinephile'], default: 'regular' },
  comfortMinutes: { type: Number, default: 45, min: 15, max: 240 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    preferredGenre: this.preferredGenre, skillLevel: this.skillLevel,
    comfortMinutes: this.comfortMinutes, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

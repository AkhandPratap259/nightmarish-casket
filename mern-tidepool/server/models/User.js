const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'guide', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  preferredHabitat: { type: String, enum: ['rockpool', 'mangrove', 'estuary', 'reef-flat'], default: 'rockpool' },
  fitnessLevel: { type: String, enum: ['gentle', 'moderate', 'strong'], default: 'moderate' },
  comfortMinutes: { type: Number, default: 120, min: 30, max: 480 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    preferredHabitat: this.preferredHabitat, fitnessLevel: this.fitnessLevel,
    comfortMinutes: this.comfortMinutes, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

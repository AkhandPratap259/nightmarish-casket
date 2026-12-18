const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'architect', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  preferredDiscipline: { type: String, enum: ['housing', 'civic', 'interior', 'landscape'], default: 'housing' },
  skillLevel: { type: String, enum: ['foundation', 'practice', 'masterclass'], default: 'practice' },
  comfortMinutes: { type: Number, default: 45, min: 15, max: 240 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    preferredDiscipline: this.preferredDiscipline, skillLevel: this.skillLevel,
    comfortMinutes: this.comfortMinutes, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

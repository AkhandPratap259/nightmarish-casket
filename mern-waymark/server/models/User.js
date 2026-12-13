const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'host', 'admin'], default: 'member' },
  city: { type: String, default: '' },
  skillLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  favouriteTerrains: { type: [String], default: [] },
  comfortKm: { type: Number, default: 12, min: 1, max: 60 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });
userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email, role: this.role, city: this.city,
    skillLevel: this.skillLevel, favouriteTerrains: this.favouriteTerrains,
    comfortKm: this.comfortKm, ratingAvg: this.ratingAvg, ratingCount: this.ratingCount
  };
};
module.exports = mongoose.model('User', userSchema);

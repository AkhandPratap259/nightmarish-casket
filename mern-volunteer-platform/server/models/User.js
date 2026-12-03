const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['volunteer', 'organiser', 'admin'], default: 'volunteer' },
  bio: { type: String, default: '' },
  neighbourhood: { type: String, default: '' },
  skills: [{ type: String }],
  causes: [{ type: String }],
  // Verified impact: hours are only credited when an organiser confirms
  // attendance after a shift, so the number is earned, not claimed.
  hoursVerified: { type: Number, default: 0 },
  shiftsAttended: { type: Number, default: 0 },
  shiftsNoShow: { type: Number, default: 0 },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    bio: this.bio,
    neighbourhood: this.neighbourhood,
    skills: this.skills,
    causes: this.causes,
    hoursVerified: this.hoursVerified,
    shiftsAttended: this.shiftsAttended,
    shiftsNoShow: this.shiftsNoShow,
    ratingAvg: this.ratingAvg,
    ratingCount: this.ratingCount,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);

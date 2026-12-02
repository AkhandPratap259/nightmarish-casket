const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'coordinator', 'admin'], default: 'member' },
  bio: { type: String, default: '' },
  neighbourhood: { type: String, default: '' },
  skills: [{ type: String }],
  // Time credits: 1 credit = 1 hour of help. New members start with 3
  // welcome credits. creditsReserved is escrow held for confirmed
  // exchanges and is released back on cancellation.
  credits: { type: Number, default: 3 },
  creditsReserved: { type: Number, default: 0 },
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
    credits: this.credits,
    creditsReserved: this.creditsReserved,
    ratingAvg: this.ratingAvg,
    ratingCount: this.ratingCount,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);

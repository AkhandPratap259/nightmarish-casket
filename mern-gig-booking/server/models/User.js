const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['musician', 'venue', 'fan', 'admin'], default: 'fan' },
  bio: { type: String, default: '' },
  city: { type: String, default: '' },
  // Musician profile.
  actName: { type: String, default: '' },
  genres: [{ type: String }],
  expectedFee: { type: Number, default: 0 },
  typicalAudience: { type: Number, default: 120 },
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
    city: this.city,
    actName: this.actName,
    genres: this.genres,
    expectedFee: this.expectedFee,
    typicalAudience: this.typicalAudience,
    ratingAvg: this.ratingAvg,
    ratingCount: this.ratingCount,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('User', userSchema);

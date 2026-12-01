const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['manager', 'presenter', 'listener'], default: 'listener' },
  // Presenter profile
  tagline: { type: String, default: '' },
  homeStation: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', default: null }
}, { timestamps: true });

userSchema.methods.toPublic = function () {
  return {
    id: this._id, name: this.name, email: this.email,
    role: this.role, tagline: this.tagline, homeStation: this.homeStation
  };
};

module.exports = mongoose.model('User', userSchema);

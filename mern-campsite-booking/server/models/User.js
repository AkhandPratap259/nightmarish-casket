const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['camper', 'host', 'admin'], default: 'camper' },
  homeBase: { type: String, default: '' }
}, { timestamps: true });

userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role, homeBase: this.homeBase };
};

module.exports = mongoose.model('User', userSchema);

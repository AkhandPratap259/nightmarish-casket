const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['member', 'lender', 'repairer', 'admin'], default: 'member' },
  skills: { type: [String], default: [] },
  neighbourhood: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);

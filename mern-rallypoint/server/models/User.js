const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['player', 'organiser', 'admin'], default: 'player' },
  skill: { type: Number, default: 50, min: 0, max: 100 },
  stamina: { type: Number, default: 50, min: 0, max: 100 },
  position: { type: String, default: '' },
  experience: { type: String, enum: ['rookie', 'regular', 'veteran'], default: 'regular' },
  gamesPlayed: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);

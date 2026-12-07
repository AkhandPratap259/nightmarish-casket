const mongoose = require('mongoose');
const gameSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  sport: { type: String, enum: ['football5', 'basketball', 'badminton', 'tennis', 'cricket'], required: true },
  court: { type: mongoose.Schema.Types.ObjectId, ref: 'Court', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startHour: { type: Number, required: true, min: 7, max: 21 },
  maxPlayers: { type: Number, required: true, min: 2, max: 22 },
  level: { type: String, enum: ['casual', 'competitive'], default: 'casual' },
  status: { type: String, enum: ['open', 'full', 'done'], default: 'open' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  players: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, joinedAt: { type: Date, default: Date.now } }]
}, { timestamps: true });
module.exports = mongoose.model('Game', gameSchema);

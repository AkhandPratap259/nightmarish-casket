const mongoose = require('mongoose');

// A listener song request. Votes are stored as user ids so one listener
// can vote only once per request; the queue order is votes desc, then age.
const requestSchema = new mongoose.Schema({
  station: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true },
  show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', default: null },
  title: { type: String, required: true, trim: true },
  artist: { type: String, required: true, trim: true },
  genre: { type: String, default: 'Mixed', trim: true },
  dedication: { type: String, default: '', maxlength: 280 },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requesterName: { type: String, required: true, trim: true },
  votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['queued', 'played', 'declined'], default: 'queued' },
  playedAt: { type: Date, default: null }
}, { timestamps: true });

requestSchema.index({ station: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('Request', requestSchema);

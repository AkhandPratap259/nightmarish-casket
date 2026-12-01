const mongoose = require('mongoose');

// An archived broadcast: what actually went out, with the requests that
// were played during it. Written by a presenter after a show airs.
const episodeSchema = new mongoose.Schema({
  station: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true },
  show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true },
  showTitle: { type: String, required: true, trim: true },
  presenterName: { type: String, required: true, trim: true },
  airedAt: { type: Date, required: true },
  durationMin: { type: Number, required: true, min: 1 },
  notes: { type: String, default: '', maxlength: 1000 },
  playedRequests: [{
    title: String,
    artist: String,
    votes: Number
  }],
  listenerCount: { type: Number, default: null } // optional, only if the presenter records it
}, { timestamps: true });

episodeSchema.index({ station: 1, airedAt: -1 });

module.exports = mongoose.model('Episode', episodeSchema);

const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  durationMin: { type: Number, required: true, min: 1, max: 30 }
}, { _id: false });

const applicationSchema = new mongoose.Schema({
  gig: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true },
  musician: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'withdrawn', 'cancelled'],
    default: 'pending'
  },
  message: { type: String, default: '' },
  // The setlist the musician plans to play. Reordered by drag-and-drop
  // on the client; the total is checked against the gig slot length.
  setlist: [songSchema]
}, { timestamps: true });

applicationSchema.index({ gig: 1, musician: 1 }, { unique: true });

applicationSchema.methods.setMinutes = function () {
  return (this.setlist || []).reduce((sum, s) => sum + (s.durationMin || 0), 0);
};

module.exports = mongoose.model('Application', applicationSchema);

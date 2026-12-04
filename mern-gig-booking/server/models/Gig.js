const mongoose = require('mongoose');

const gigSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  venue: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  // Minutes from midnight, e.g. 19:00 -> 1140.
  startMin: { type: Number, required: true, min: 0, max: 1439 },
  endMin: { type: Number, required: true, min: 1, max: 1440 },
  genre: { type: String, required: true, trim: true },
  feeOffered: { type: Number, required: true, min: 0 },
  capacity: { type: Number, required: true, min: 10 },
  city: { type: String, required: true, trim: true },
  stage: { type: String, default: 'Main Stage' },
  description: { type: String, default: '' },
  status: {
    type: String,
    enum: ['open', 'booked', 'cancelled', 'completed'],
    default: 'open'
  },
  bookedMusician: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

gigSchema.methods.slotMinutes = function () {
  return this.endMin - this.startMin;
};

module.exports = mongoose.model('Gig', gigSchema);

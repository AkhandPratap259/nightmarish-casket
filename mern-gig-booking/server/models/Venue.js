const mongoose = require('mongoose');

const venueSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  city: { type: String, required: true, trim: true },
  address: { type: String, default: '' },
  capacity: { type: Number, required: true, min: 10 },
  stage: { type: String, default: 'Main Stage' },
  description: { type: String, default: '' },
  genres: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Venue', venueSchema);

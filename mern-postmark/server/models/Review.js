const mongoose = require('mongoose');
const reviewSchema = new mongoose.Schema({
  exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '' }
}, { timestamps: true });
reviewSchema.index({ exchange: 1, member: 1 }, { unique: true });
module.exports = mongoose.model('Review', reviewSchema);

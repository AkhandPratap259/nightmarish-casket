const mongoose = require('mongoose');

const followSchema = new mongoose.Schema({
  follower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['musician', 'venue'], required: true },
  // A User id when targetType is 'musician', a Venue id when 'venue'.
  // Looked up manually in the follows routes, not populated.
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true }
}, { timestamps: true });

followSchema.index({ follower: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model('Follow', followSchema);

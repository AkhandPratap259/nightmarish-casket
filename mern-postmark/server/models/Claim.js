const mongoose = require('mongoose');
const claimSchema = new mongoose.Schema({
  exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['claimed', 'written', 'posted', 'delivered', 'cancelled'], default: 'claimed' },
  note: { type: String, default: '' },
  totalInr: { type: Number, required: true, min: 0 }
}, { timestamps: true });
claimSchema.index({ exchange: 1, member: 1 }, { unique: true, partialFilterExpression: { status: { $ne: 'cancelled' } } });
module.exports = mongoose.model('Claim', claimSchema);

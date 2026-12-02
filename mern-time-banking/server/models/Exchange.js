const mongoose = require('mongoose');

const exchangeSchema = new mongoose.Schema({
  offer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', default: null },
  request: { type: mongoose.Schema.Types.ObjectId, ref: 'HelpRequest', default: null },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hours: { type: Number, required: true, min: 0.5, max: 8 },
  scheduledAt: { type: Date, default: null },
  notes: { type: String, default: '' },
  // proposed -> confirmed (credits escrowed) -> completed (credits move)
  // or cancelled (escrow released).
  status: {
    type: String,
    enum: ['proposed', 'confirmed', 'completed', 'cancelled'],
    default: 'proposed'
  },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Exchange', exchangeSchema);

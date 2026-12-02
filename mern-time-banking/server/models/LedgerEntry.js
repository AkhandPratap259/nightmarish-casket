const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // welcome: 3 starter credits. hold: escrowed on confirm (negative).
  // release: escrow returned on cancel. earn/spend: settled on completion.
  type: {
    type: String,
    enum: ['welcome', 'earn', 'spend', 'hold', 'release', 'adjust'],
    required: true
  },
  hours: { type: Number, required: true },
  balanceAfter: { type: Number, required: true },
  exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', default: null },
  note: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('LedgerEntry', ledgerSchema);

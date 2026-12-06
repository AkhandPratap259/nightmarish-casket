const mongoose = require('mongoose');
const loanSchema = new mongoose.Schema({
  tool: { type: mongoose.Schema.Types.ObjectId, ref: 'Tool', required: true },
  borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['requested', 'approved', 'out', 'returned', 'completed', 'cancelled', 'overdue'], default: 'requested' },
  conditionOut: { type: String, enum: ['excellent', 'good', 'fair'], default: 'good' },
  conditionIn: { type: String, enum: ['excellent', 'good', 'fair', 'damaged'] },
  returnedAt: { type: Date },
  lateDays: { type: Number, default: 0 },
  fine: { type: Number, default: 0 },
  note: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Loan', loanSchema);

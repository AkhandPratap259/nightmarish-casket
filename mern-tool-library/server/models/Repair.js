const mongoose = require('mongoose');
const repairSchema = new mongoose.Schema({
  itemName: { type: String, required: true, trim: true },
  category: { type: String, required: true },
  issue: { type: String, required: true },
  skillNeeded: { type: String, default: '' },
  status: { type: String, enum: ['queued', 'diagnosed', 'repairing', 'fixed', 'unfixable'], default: 'queued' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  repairer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  estimate: { type: Number, default: 0, min: 0 },
  outcome: { type: String, default: '' },
  matchScore: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('Repair', repairSchema);

const mongoose = require('mongoose');
const toolSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ['Power Tools', 'Garden', 'Kitchen', 'DIY', 'Electronics', 'Sewing', 'Cleaning', 'Outdoor'] },
  description: { type: String, default: '' },
  condition: { type: String, enum: ['excellent', 'good', 'fair'], default: 'good' },
  status: { type: String, enum: ['available', 'borrowed', 'maintenance', 'retired'], default: 'available' },
  deposit: { type: Number, default: 0, min: 0 },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  zone: { type: String, default: 'DIY' },
  x: { type: Number, default: 50 },
  y: { type: Number, default: 50 },
  tags: { type: [String], default: [] },
  borrowCount: { type: Number, default: 0 }
}, { timestamps: true });
module.exports = mongoose.model('Tool', toolSchema);

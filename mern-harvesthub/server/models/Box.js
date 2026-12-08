const mongoose = require('mongoose');
const boxSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', required: true },
  week: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  harvestDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  items: [{
    name: { type: String, required: true },
    qty: { type: String, default: '' },
    inSeason: { type: Boolean, default: true }
  }],
  price: { type: Number, required: true, min: 0 },
  marketPrice: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0 },
  serves: { type: Number, default: 4, min: 1 },
  description: { type: String, default: '' },
  tags: { type: [String], default: [] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
module.exports = mongoose.model('Box', boxSchema);

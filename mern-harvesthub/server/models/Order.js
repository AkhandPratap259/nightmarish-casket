const mongoose = require('mongoose');
const orderSchema = new mongoose.Schema({
  box: { type: mongoose.Schema.Types.ObjectId, ref: 'Box', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  qty: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['ordered', 'packed', 'delivering', 'delivered', 'cancelled'], default: 'ordered' },
  address: { type: String, default: '' },
  deliveryDay: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Order', orderSchema);

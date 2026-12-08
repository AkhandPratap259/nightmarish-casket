const express = require('express');
const Box = require('../models/Box');
const Order = require('../models/Order');
const { auth, requireRole } = require('../middleware/auth');
const router = express.Router();
const NEXT = { ordered: 'packed', packed: 'delivering', delivering: 'delivered' };
function populate(order) {
  return order.populate('box', 'name price farm week').then((o) => o.populate('user', 'name email'));
}
router.get('/', auth, async (req, res) => {
  const q = {};
  if (req.user.role === 'customer') q.user = req.user.id;
  else if (req.query.scope === 'mine') q.user = req.user.id;
  if (req.query.status) q.status = req.query.status;
  if (req.query.box) q.box = req.query.box;
  const orders = await Order.find(q).populate('box', 'name price farm week').populate('user', 'name email').sort({ createdAt: -1 });
  res.json(orders);
});
router.post('/', auth, async (req, res) => {
  const { box: boxId, qty, address, deliveryDay } = req.body || {};
  if (!boxId) return res.status(400).json({ message: 'A box is required' });
  const count = Math.max(1, Math.floor(Number(qty) || 1));
  // Atomic claim: the stock decrement only succeeds while enough boxes
  // remain. Two concurrent claims for the last box cannot both win — the
  // loser sees no matching box and gets a 409.
  const box = await Box.findOneAndUpdate(
    { _id: boxId, stock: { $gte: count } },
    { $inc: { stock: -count } },
    { new: true }
  ).populate('farm', 'name');
  if (!box) {
    const existing = await Box.findById(boxId);
    if (!existing) return res.status(404).json({ message: 'Box not found' });
    return res.status(409).json({ message: `Only ${existing.stock} left of ${existing.name} — try a smaller quantity` });
  }
  try {
    const order = await Order.create({
      box: box._id, user: req.user.id, qty: count, unitPrice: box.price,
      total: box.price * count, status: 'ordered', address: address || '', deliveryDay: deliveryDay || ''
    });
    const full = await populate(order);
    req.app.get('io').to('harvesthub').emit('order:created', { id: full._id, box: box.name, qty: count, status: 'ordered' });
    req.app.get('io').to('harvesthub').emit('box:stock', { box: box._id, stock: box.stock });
    res.status(201).json(full);
  } catch (err) {
    // Give the stock back if the order itself could not be created.
    await Box.updateOne({ _id: box._id }, { $inc: { stock: count } });
    throw err;
  }
});
router.patch('/:id/cancel', auth, async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (String(order.user) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the buyer or an admin can cancel this' });
  }
  if (order.status === 'cancelled') return res.status(409).json({ message: 'This order is already cancelled' });
  if (order.status === 'delivered') return res.status(409).json({ message: 'A delivered order cannot be cancelled' });
  order.status = 'cancelled';
  await order.save();
  await Box.updateOne({ _id: order.box }, { $inc: { stock: order.qty } });
  const updated = await Box.findById(order.box);
  req.app.get('io').to('harvesthub').emit('order:cancelled', { id: order._id });
  if (updated) req.app.get('io').to('harvesthub').emit('box:stock', { box: updated._id, stock: updated.stock });
  res.json(await populate(order));
});
router.patch('/:id/advance', auth, requireRole('farmer', 'admin'), async (req, res) => {
  const order = await Order.findById(req.params.id).populate('box', 'farm');
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.status === 'cancelled') return res.status(409).json({ message: 'A cancelled order cannot move forward' });
  if (order.status === 'delivered') return res.status(409).json({ message: 'This order is already delivered' });
  // A farmer may only advance orders for boxes from their own farm.
  if (req.user.role === 'farmer') {
    const Farm = require('../models/Farm');
    const farm = await Farm.findById(order.box.farm);
    if (!farm || String(farm.owner) !== req.user.id) {
      return res.status(403).json({ message: 'You can only move orders for your own farm' });
    }
  }
  order.status = NEXT[order.status];
  await order.save();
  req.app.get('io').to('harvesthub').emit('order:status', { id: order._id, status: order.status });
  res.json(await populate(order));
});
module.exports = router;

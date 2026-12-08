const express = require('express');
const Box = require('../models/Box');
const Farm = require('../models/Farm');
const Order = require('../models/Order');
const { computeFreshness } = require('../lib/freshness');
const { auth } = require('../middleware/auth');
const router = express.Router();
router.get('/analytics', auth, async (req, res) => {
  const [farms, boxes, orders] = await Promise.all([
    Farm.find({}),
    Box.find({}).populate('farm', 'name area distanceKm farming'),
    Order.find({}).populate('box', 'name price farm')
  ]);
  const liveOrders = orders.filter((o) => o.status !== 'cancelled');
  const revenue = liveOrders.reduce((s, o) => s + (o.total || 0), 0);
  const byStatus = {};
  orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1; });
  const boxesLeft = boxes.reduce((s, b) => s + b.stock, 0);
  const scored = boxes.map((b) => ({ id: b._id, name: b.name, score: computeFreshness(b.toObject(), b.farm).score }));
  const avgFreshness = scored.length ? Math.round(scored.reduce((s, b) => s + b.score, 0) / scored.length) : 0;
  const topFresh = [...scored].sort((a, b) => b.score - a.score).slice(0, 5);
  const priceCompare = boxes.map((b) => ({
    name: b.name, price: b.price, marketPrice: b.marketPrice,
    saving: Math.max(0, b.marketPrice - b.price)
  })).sort((a, b) => b.saving - a.saving).slice(0, 6);
  const byFarm = farms.map((f) => ({
    farm: f.name, boxes: boxes.filter((b) => String(b.farm._id) === String(f._id)).length,
    orders: liveOrders.filter((o) => o.box && String(o.box.farm) === String(f._id)).length
  }));
  res.json({
    counts: { farms: farms.length, boxes: boxes.length, orders: orders.length, boxesLeft },
    revenue, byStatus, avgFreshness, topFresh, priceCompare, byFarm,
    recentOrders: orders.slice(0, 8).map((o) => ({
      id: o._id, box: o.box ? o.box.name : 'Box removed', qty: o.qty, total: o.total, status: o.status, createdAt: o.createdAt
    }))
  });
});
module.exports = router;

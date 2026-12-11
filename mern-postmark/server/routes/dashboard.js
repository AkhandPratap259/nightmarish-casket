const express = require('express');
const Claim = require('../models/Claim');
const Exchange = require('../models/Exchange');
const { auth } = require('../middleware/auth');
const { matchScore } = require('../lib/score');
const User = require('../models/User');
const router = express.Router();

router.get('/analytics', auth, async (req, res) => {
  let claimQuery = {};
  let exchangeQuery = {};
  if (req.user.role === 'member') claimQuery = { member: req.user.id };
  if (req.user.role === 'host') {
    const mine = await Exchange.find({ host: req.user.id }).select('_id').lean();
    claimQuery = { exchange: { $in: mine.map((e) => e._id) } };
    exchangeQuery = { host: req.user.id };
  }
  const [claims, exchanges, viewer] = await Promise.all([
    Claim.find(claimQuery).populate('exchange', 'title theme').lean(),
    Exchange.find(exchangeQuery).populate('host', 'name ratingAvg ratingCount').lean(),
    User.findById(req.user.id).lean()
  ]);
  const byStatus = { claimed: 0, written: 0, posted: 0, delivered: 0, cancelled: 0 };
  const byTheme = {};
  let postage = 0;
  for (const c of claims) {
    byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    if (c.exchange && c.exchange.theme) byTheme[c.exchange.theme] = (byTheme[c.exchange.theme] || 0) + 1;
    if (c.status !== 'cancelled') postage += c.totalInr || 0;
  }
  const open = await Exchange.find({ status: 'open' }).populate('host', 'name ratingAvg ratingCount').lean();
  const topExchanges = open
    .map((ex) => ({ id: ex._id, title: ex.title, theme: ex.theme, slotsLeft: ex.slotsLeft, score: matchScore(ex, ex.host, viewer).score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  res.json({
    role: req.user.role,
    totals: {
      claims: claims.length,
      delivered: byStatus.delivered,
      inTransit: byStatus.written + byStatus.posted,
      exchanges: exchanges.length,
      openSlots: open.reduce((s, e) => s + e.slotsLeft, 0),
      postageInr: postage
    },
    byStatus,
    byTheme: Object.entries(byTheme).map(([theme, count]) => ({ theme, count })).sort((a, b) => b.count - a.count),
    topExchanges,
    avgScore: topExchanges.length ? Math.round(open.reduce((s, e) => s + matchScore(e, e.host, viewer).score, 0) / open.length) : 0
  });
});
module.exports = router;

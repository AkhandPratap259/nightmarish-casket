const express = require('express');
const CelestialObject = require('../models/CelestialObject');
const Session = require('../models/Session');
const ObservationLog = require('../models/ObservationLog');
const Equipment = require('../models/Equipment');
const { auth } = require('../middleware/auth');
const { moonInfo, visibilityScore } = require('../utils/astro');
const router = express.Router();

router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const [objectCount, sessionCount, logCount, equipmentCount, logsThisMonth, upcoming] = await Promise.all([
      CelestialObject.countDocuments(),
      Session.countDocuments({ user: userId }),
      ObservationLog.countDocuments({ user: userId }),
      Equipment.countDocuments({ user: userId }),
      ObservationLog.countDocuments({ user: userId, date: { $gte: monthStart } }),
      Session.find({ user: userId, status: 'planned', date: { $gte: now } }).sort({ date: 1 }).limit(3).populate('targets.object')
    ]);
    // Top observed objects (aggregation with ObjectId user match)
    const mongoose = require('mongoose');
    const top = await ObservationLog.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      { $group: { _id: '$object', count: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
      { $sort: { count: -1 } }, { $limit: 5 },
      { $lookup: { from: 'celestialobjects', localField: '_id', foreignField: '_id', as: 'object' } },
      { $unwind: '$object' },
      { $project: { name: '$object.name', catalogueId: '$object.catalogueId', count: 1, avgRating: { $round: ['$avgRating', 1] } } }
    ]);
    // Monthly visibility bar data: average visibility score per month for the catalogue
    const objects = await CelestialObject.find();
    const monthlyVisibility = Array.from({ length: 12 }, (_, m) => {
      const date = new Date(Date.UTC(now.getFullYear(), m, 15));
      const avg = objects.length ? Math.round(objects.reduce((s, o) => s + visibilityScore(o, date, 28.6).score, 0) / objects.length) : 0;
      return { month: m + 1, averageScore: avg };
    });
    res.json({ objectCount, sessionCount, logCount, equipmentCount, logsThisMonth, upcomingSessions: upcoming, topObserved: top, monthlyVisibility, moon: moonInfo(now) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
module.exports = router;

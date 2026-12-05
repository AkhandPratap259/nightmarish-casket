const express = require('express');
const Story = require('../models/Story');
const Claim = require('../models/Claim');
const User = require('../models/User');
const { credibility } = require('../lib/credibility');
const { auth, requireRole } = require('../middleware/auth');
const { TOPICS } = require('./stories');

const router = express.Router();

// Newsroom queue: everything not yet published or debunked, oldest first.
router.get('/queue', auth, requireRole('reporter', 'editor', 'admin'), async (req, res) => {
  const stories = await Story.find({ status: { $nin: ['published', 'debunked'] } })
    .populate('submittedBy', 'name role')
    .populate('assignee', 'name role')
    .sort({ createdAt: 1 });
  res.json(stories.map((s) => {
    const obj = s.toObject();
    obj.credibility = credibility(obj.evidence || [], obj.editorConfirmed);
    return obj;
  }));
});

// Desk analytics, computed from live data only. Public: aggregates only, no personal data.
router.get('/analytics', async (req, res) => {
  const [byStatus, byTopic, published, claims, total] = await Promise.all([
    Story.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Story.aggregate([{ $group: { _id: '$topic', count: { $sum: 1 } } }]),
    Story.find({ status: 'published' }).select('createdAt publishedAt evidence editorConfirmed'),
    Claim.aggregate([{ $group: { _id: '$verdict', count: { $sum: 1 } } }]),
    Story.countDocuments()
  ]);

  const statusCounts = Object.fromEntries(byStatus.map((r) => [r._id, r.count]));
  const topicCounts = TOPICS.map((t) => ({
    topic: t,
    count: (byTopic.find((r) => r._id === t) || { count: 0 }).count
  }));

  // Verification velocity: median hours from submission to publication.
  const hours = published
    .filter((s) => s.publishedAt)
    .map((s) => (new Date(s.publishedAt) - new Date(s.createdAt)) / 3600000)
    .sort((a, b) => a - b);
  const medianHours = hours.length ? hours[Math.floor(hours.length / 2)] : null;

  const scores = published.map((s) => credibility(s.evidence, s.editorConfirmed).score);
  const avgCredibility = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  res.json({
    total,
    statusCounts,
    topicCounts,
    verdictCounts: Object.fromEntries(claims.map((r) => [r._id, r.count])),
    publishedCount: published.length,
    medianHoursToPublish: medianHours === null ? null : Math.round(medianHours * 10) / 10,
    avgCredibility
  });
});

// Topic list with live counts, plus the signed-in reader's follows.
router.get('/topics', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('followedTopics');
  const counts = await Story.aggregate([{ $group: { _id: '$topic', count: { $sum: 1 } } }]);
  res.json(TOPICS.map((t) => ({
    topic: t,
    count: (counts.find((r) => r._id === t) || { count: 0 }).count,
    followed: user ? user.followedTopics.includes(t) : false
  })));
});

router.post('/topics/:topic/follow', auth, async (req, res) => {
  const topic = req.params.topic;
  if (!TOPICS.includes(topic)) return res.status(400).json({ message: 'Unknown topic' });
  const user = await User.findById(req.user.id);
  const idx = user.followedTopics.indexOf(topic);
  if (idx >= 0) user.followedTopics.splice(idx, 1);
  else user.followedTopics.push(topic);
  await user.save();
  res.json({ followedTopics: user.followedTopics });
});

module.exports = router;

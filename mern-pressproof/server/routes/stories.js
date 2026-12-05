const express = require('express');
const Story = require('../models/Story');
const Correction = require('../models/Correction');
const { credibility } = require('../lib/credibility');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
const TOPICS = ['Civic', 'Health', 'Education', 'Transport', 'Environment', 'Markets', 'Culture', 'Sport'];

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

function withCredibility(story) {
  const obj = story.toObject ? story.toObject() : story;
  obj.credibility = credibility(obj.evidence || [], obj.editorConfirmed);
  return obj;
}

function wire(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit('wire', { event, ...payload, at: new Date().toISOString() });
}

// Public: published front page + search. Authenticated users also see the pipeline.
router.get('/', async (req, res) => {
  const { status, topic, q } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (topic) filter.topic = topic;
  if (q) filter.$text = { $search: q };
  const stories = await Story.find(filter)
    .populate('submittedBy', 'name role')
    .populate('assignee', 'name role')
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(60);
  res.json(stories.map(withCredibility));
});

router.get('/:id', async (req, res) => {
  const story = await Story.findById(req.params.id)
    .populate('submittedBy', 'name role')
    .populate('assignee', 'name role')
    .populate('history.by', 'name role');
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const corrections = await Correction.find({ story: story._id }).populate('createdBy', 'name role').sort({ createdAt: -1 });
  const obj = withCredibility(story);
  obj.corrections = corrections;
  res.json(obj);
});

// Submit a tip / story. Any signed-in user can tip; reporters and editors draft full stories.
router.post('/', auth, async (req, res) => {
  const { title, summary, body, topic, location } = req.body || {};
  if (!title || !summary) return res.status(400).json({ message: 'A headline and a summary are required' });
  if (!TOPICS.includes(topic)) return res.status(400).json({ message: `Topic must be one of: ${TOPICS.join(', ')}` });
  const slug = slugify(title);
  const clash = await Story.findOne({ $or: [{ slug }, { title: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }] });
  if (clash) return res.status(409).json({ message: 'A tip with this headline is already on the desk', existingId: clash._id });
  const story = await Story.create({
    title: title.trim(), slug, summary: summary.trim(), body: body || '',
    topic, location: location || '', submittedBy: req.user.id,
    history: [{ status: 'received', by: req.user.id }]
  });
  wire(req, 'tip-received', { storyId: story._id, title: story.title, topic });
  res.status(201).json(withCredibility(story));
});

// Advance the verification pipeline. Editor/admin only; illegal moves are rejected.
router.patch('/:id/status', auth, requireRole('editor', 'admin'), async (req, res) => {
  const { status } = req.body || {};
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const allowed = Story.NEXT[story.status] || [];
  if (!allowed.includes(status)) {
    return res.status(409).json({ message: `Cannot move from ${story.status} to ${status || 'nothing'}. Allowed next: ${allowed.join(', ') || 'none'}` });
  }
  if (status === 'verified' && !story.editorConfirmed) {
    // Verification needs at least one supporting evidence item first.
    if (!story.evidence.some((e) => e.stance === 'supporting')) {
      return res.status(409).json({ message: 'Add at least one supporting evidence item before marking verified' });
    }
    story.editorConfirmed = true;
  }
  if (status === 'published') {
    if (credibility(story.evidence, story.editorConfirmed).score < 20) {
      return res.status(409).json({ message: 'Credibility is too low to publish — add stronger evidence first' });
    }
    story.publishedAt = new Date();
  }
  story.status = status;
  story.history.push({ status, by: req.user.id });
  await story.save();
  wire(req, 'status-change', { storyId: story._id, title: story.title, status });
  res.json(withCredibility(story));
});

// Assign a story to a reporter/editor.
router.patch('/:id/assign', auth, requireRole('editor', 'admin'), async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  story.assignee = req.body.userId || req.user.id;
  await story.save();
  res.json(withCredibility(story));
});

// Add an evidence item. Reporters and editors only.
router.post('/:id/evidence', auth, requireRole('reporter', 'editor', 'admin'), async (req, res) => {
  const { label, sourceType, url, stance, note } = req.body || {};
  if (!label || !sourceType) return res.status(400).json({ message: 'Evidence needs a label and a source type' });
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  if (story.status === 'published') return res.status(409).json({ message: 'Published stories take corrections, not new evidence' });
  story.evidence.push({ label, sourceType, url: url || '', stance: stance || 'supporting', note: note || '', addedBy: req.user.id });
  await story.save();
  res.status(201).json(withCredibility(story));
});

// Flag a story for review. One flag per reader.
router.post('/:id/flag', auth, async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  if (story.flaggedBy.some((id) => String(id) === req.user.id)) {
    return res.status(409).json({ message: 'You already flagged this story' });
  }
  story.flaggedBy.push(req.user.id);
  story.flags += 1;
  await story.save();
  res.json({ flags: story.flags });
});

// Post a correction on a published story. Editor/admin only; corrections are versioned.
router.post('/:id/corrections', auth, requireRole('editor', 'admin'), async (req, res) => {
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ message: 'Correction text is required' });
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const correction = await Correction.create({ story: story._id, text, createdBy: req.user.id });
  wire(req, 'correction', { storyId: story._id, title: story.title });
  res.status(201).json(correction);
});

module.exports = router;
module.exports.TOPICS = TOPICS;

const express = require('express');
const Claim = require('../models/Claim');
const { credibility } = require('../lib/credibility');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();
const VERDICTS = ['true', 'mostly-true', 'mixed', 'misleading', 'false', 'unverified'];
const VERDICT_LABELS = {
  true: 'True',
  'mostly-true': 'Mostly true',
  mixed: 'Mixed',
  misleading: 'Misleading',
  false: 'False',
  unverified: 'Unverified'
};

router.get('/', async (req, res) => {
  const { verdict, topic } = req.query;
  const filter = {};
  if (verdict) filter.verdict = verdict;
  if (topic) filter.topic = topic;
  const claims = await Claim.find(filter).populate('checkedBy', 'name role').sort({ createdAt: -1 }).limit(60);
  res.json(claims.map((c) => {
    const obj = c.toObject();
    obj.credibility = credibility(obj.evidence || [], obj.verdict !== 'unverified');
    obj.verdictLabel = VERDICT_LABELS[obj.verdict];
    return obj;
  }));
});

router.post('/', auth, requireRole('editor', 'admin'), async (req, res) => {
  const { statement, speaker, context, topic, story } = req.body || {};
  if (!statement) return res.status(400).json({ message: 'A statement to check is required' });
  const claim = await Claim.create({
    statement: statement.trim(), speaker: speaker || '', context: context || '',
    topic: topic || 'Civic', story: story || null, checkedBy: req.user.id,
    verdictHistory: [{ verdict: 'unverified', by: req.user.id }]
  });
  res.status(201).json(claim);
});

router.post('/:id/evidence', auth, requireRole('reporter', 'editor', 'admin'), async (req, res) => {
  const { label, sourceType, url, stance } = req.body || {};
  if (!label || !sourceType) return res.status(400).json({ message: 'Evidence needs a label and a source type' });
  const claim = await Claim.findById(req.params.id);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  claim.evidence.push({ label, sourceType, url: url || '', stance: stance || 'supporting' });
  await claim.save();
  res.status(201).json(claim);
});

// Set a verdict. Changing a verdict after the first one is recorded in history.
router.patch('/:id/verdict', auth, requireRole('editor', 'admin'), async (req, res) => {
  const { verdict, summary } = req.body || {};
  if (!VERDICTS.includes(verdict)) return res.status(400).json({ message: `Verdict must be one of: ${VERDICTS.join(', ')}` });
  const claim = await Claim.findById(req.params.id);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  if (verdict !== 'unverified' && claim.evidence.length === 0) {
    return res.status(409).json({ message: 'Add at least one evidence item before giving a verdict' });
  }
  claim.verdict = verdict;
  if (summary !== undefined) claim.summary = summary;
  claim.verdictHistory.push({ verdict, by: req.user.id });
  await claim.save();
  const io = req.app.get('io');
  if (io) io.emit('wire', { event: 'verdict', claimId: claim._id, verdict, at: new Date().toISOString() });
  res.json(claim);
});

module.exports = router;

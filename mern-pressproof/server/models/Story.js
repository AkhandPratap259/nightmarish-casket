const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  sourceType: {
    type: String,
    enum: ['primary-document', 'official-statement', 'expert', 'eyewitness', 'secondary-report', 'social-post'],
    required: true
  },
  url: { type: String, default: '' },
  stance: { type: String, enum: ['supporting', 'contested', 'neutral'], default: 'supporting' },
  note: { type: String, default: '' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { _id: true });

const PIPELINE = ['received', 'triaging', 'verifying', 'verified', 'published'];
const NEXT = {
  received: ['triaging', 'debunked'],
  triaging: ['verifying', 'debunked'],
  verifying: ['verified', 'debunked'],
  verified: ['published', 'debunked'],
  published: [],
  debunked: []
};

const storySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  summary: { type: String, required: true },
  body: { type: String, default: '' },
  topic: { type: String, required: true },
  location: { type: String, default: '' },
  status: { type: String, enum: [...PIPELINE, 'debunked'], default: 'received' },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  evidence: { type: [evidenceSchema], default: [] },
  editorConfirmed: { type: Boolean, default: false },
  publishedAt: { type: Date, default: null },
  flags: { type: Number, default: 0 },
  flaggedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  history: [{ status: String, at: { type: Date, default: Date.now }, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }]
}, { timestamps: true });

storySchema.index({ title: 'text', summary: 'text', body: 'text' });

storySchema.pre('validate', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  }
  next();
});

module.exports = mongoose.model('Story', storySchema);
module.exports.PIPELINE = PIPELINE;
module.exports.NEXT = NEXT;

const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  statement: { type: String, required: true, trim: true },
  speaker: { type: String, default: '' },
  context: { type: String, default: '' },
  verdict: {
    type: String,
    enum: ['true', 'mostly-true', 'mixed', 'misleading', 'false', 'unverified'],
    default: 'unverified'
  },
  summary: { type: String, default: '' },
  topic: { type: String, default: 'Civic' },
  story: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', default: null },
  evidence: [{
    label: { type: String, required: true },
    sourceType: {
      type: String,
      enum: ['primary-document', 'official-statement', 'expert', 'eyewitness', 'secondary-report', 'social-post'],
      required: true
    },
    url: { type: String, default: '' },
    stance: { type: String, enum: ['supporting', 'contested', 'neutral'], default: 'supporting' }
  }],
  checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verdictHistory: [{ verdict: String, at: { type: Date, default: Date.now }, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } }]
}, { timestamps: true });

module.exports = mongoose.model('Claim', claimSchema);

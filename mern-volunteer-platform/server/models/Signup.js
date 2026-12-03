const mongoose = require('mongoose');

const signupSchema = new mongoose.Schema({
  shift: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
  volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // confirmed: holds one of the shift's capacity seats.
  // waitlisted: queued in waitlistPosition order; auto-promoted when a
  // confirmed volunteer cancels. attended / no-show are set by the
  // organiser when the shift is completed.
  status: {
    type: String,
    enum: ['confirmed', 'waitlisted', 'cancelled', 'attended', 'no-show'],
    default: 'confirmed'
  },
  waitlistPosition: { type: Number, default: 0 }
}, { timestamps: true });

signupSchema.index({ shift: 1, volunteer: 1 }, { unique: true });
signupSchema.index({ shift: 1, status: 1, waitlistPosition: 1 });

module.exports = mongoose.model('Signup', signupSchema);

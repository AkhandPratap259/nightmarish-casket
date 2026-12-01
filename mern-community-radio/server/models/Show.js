const mongoose = require('mongoose');

// A recurring weekly show. dayOfWeek: 0 = Sunday … 6 = Saturday.
// startMin / endMin are minutes after midnight; endMin may be <= startMin
// for overnight shows that cross midnight.
const showSchema = new mongoose.Schema({
  station: { type: mongoose.Schema.Types.ObjectId, ref: 'Station', required: true },
  title: { type: String, required: true, trim: true },
  presenter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  presenterName: { type: String, required: true, trim: true },
  dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
  startMin: { type: Number, required: true, min: 0, max: 1439 },
  endMin: { type: Number, required: true, min: 0, max: 1439 },
  genre: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  live: { type: Boolean, default: true } // a show can be paused without deleting it
}, { timestamps: true });

// Same station + same weekday must not overlap. Enforced in the route
// (a 409 naming the clashing show) because the overlap test needs the
// overnight wrap-around; this index only speeds the lookup.
showSchema.index({ station: 1, dayOfWeek: 1 });

showSchema.methods.slotLabel = function () {
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return `${fmt(this.startMin)}–${fmt(this.endMin)}`;
};

module.exports = mongoose.model('Show', showSchema);

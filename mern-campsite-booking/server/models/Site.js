const mongoose = require('mongoose');

// A reservation entry lives on the site document so a pitch claim can be
// made atomically: findOneAndUpdate only pushes the new range when no
// overlapping reservation exists for that pitch. See routes/bookings.js.
const reservationSchema = new mongoose.Schema({
  pitch: { type: Number, required: true },
  from: { type: Date, required: true },
  to: { type: Date, required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }
}, { _id: false });

const siteSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  elevationM: { type: Number, required: true, min: 0 },
  bortle: { type: Number, required: true, min: 1, max: 9 },
  distanceFromCityKm: { type: Number, required: true, min: 0 },
  pricePerNight: { type: Number, required: true, min: 0 },
  pitches: { type: Number, required: true, min: 1, max: 40 },
  amenities: [{ type: String, trim: true }],
  description: { type: String, default: '' },
  latitude: { type: Number, default: 0 },
  longitude: { type: Number, default: 0 },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reservations: [reservationSchema],
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 }
}, { timestamps: true });

siteSchema.methods.freePitches = function (from, to) {
  let free = 0;
  for (let p = 1; p <= this.pitches; p += 1) {
    const clash = this.reservations.some((r) => r.pitch === p && r.from < to && r.to > from);
    if (!clash) free += 1;
  }
  return free;
};

module.exports = mongoose.model('Site', siteSchema);

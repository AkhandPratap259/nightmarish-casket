const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/compatibility');

const appointmentSchema = new mongoose.Schema({
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  camp: { type: mongoose.Schema.Types.ObjectId, ref: 'Camp' },
  bankName: { type: String, trim: true },
  date: { type: Date, required: true },
  slot: { type: String, required: true, trim: true },
  status: { type: String, enum: ['booked', 'confirmed', 'completed', 'no-show', 'cancelled'], default: 'booked' },
  bloodGroup: { type: String, enum: BLOOD_GROUPS }
}, { timestamps: true });

const campSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  address: { type: String, trim: true, default: '' },
  date: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  totalSlots: { type: Number, required: true, min: 1 },
  bookedSlots: { type: Number, default: 0, min: 0 },
  organizer: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' }
}, { timestamps: true });

module.exports = {
  Appointment: mongoose.model('Appointment', appointmentSchema),
  Camp: mongoose.model('Camp', campSchema)
};

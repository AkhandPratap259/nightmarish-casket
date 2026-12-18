const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Booking = require('./models/Booking');
const Review = require('./models/Review');
const at = (days, hour, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute, 0, 0); return d; };
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, architect, architect2, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@draftline.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredDiscipline: 'housing', skillLevel: 'practice', comfortMinutes: 60 },
    { name: 'Kavita Rao', email: 'architect@draftline.example', passwordHash: hash, role: 'architect', city: 'Bengaluru', preferredDiscipline: 'housing', skillLevel: 'masterclass', comfortMinutes: 120, ratingAvg: 5, ratingCount: 1 },
    { name: 'Rohan Mehta', email: 'rohan@draftline.example', passwordHash: hash, role: 'architect', city: 'Hyderabad', preferredDiscipline: 'civic', skillLevel: 'masterclass', comfortMinutes: 120, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@draftline.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredDiscipline: 'housing', skillLevel: 'practice', comfortMinutes: 60 },
    { name: 'Rina Reader', email: 'rina@draftline.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredDiscipline: 'civic', skillLevel: 'foundation', comfortMinutes: 45 }
  ]);
  const rows = [
    { architect: architect._id, title: 'Bengaluru Courtyard Housing Crit', location: 'Bengaluru — Indiranagar Studio', discipline: 'housing', difficulty: 'foundation', startsAt: at(2, 11, 0), durationMinutes: 45, seatsTotal: 12, seatsLeft: 9, priceInr: 899, detailIndex: 82, features: ['A1 sheets', 'redlines', 'courtyard models'], description: 'Bring plans, sections and one courtyard model. We test daylight, privacy gradients and whether the shared court earns its area.' },
    { architect: architect2._id, title: 'Hyderabad Civic Section Review', location: 'Hyderabad — Banjara Hills Studio', discipline: 'civic', difficulty: 'practice', startsAt: at(3, 15, 0), durationMinutes: 60, seatsTotal: 10, seatsLeft: 6, priceInr: 1199, detailIndex: 64, features: ['long sections', 'public realm'], description: 'A section-first review for civic buildings: thresholds, ramps, shade and the route a stranger takes without asking.' },
    { architect: architect._id, title: 'Pune Interior Detail Masterclass', location: 'Pune — Koregaon Park Studio', discipline: 'interior', difficulty: 'masterclass', startsAt: at(5, 10, 0), durationMinutes: 90, seatsTotal: 8, seatsLeft: 3, priceInr: 2499, detailIndex: 88, features: ['1:5 details', 'material samples'], description: 'Ninety minutes on junctions: skirting, shadow gaps, stone edges and the details contractors actually build.' },
    { architect: architect2._id, title: 'Chennai Landscape Site Plan Clinic', location: 'Chennai — Alwarpet Studio', discipline: 'landscape', difficulty: 'practice', startsAt: at(7, 9, 30), durationMinutes: 75, seatsTotal: 12, seatsLeft: 10, priceInr: 1799, detailIndex: 42, features: ['site sections', 'planting plans'], description: 'An honestly under-resolved set of drawings gets broad-brush feedback first: levels, drainage and tree canopy before species lists.' },
    { architect: architect2._id, title: 'Ahmedabad Housing Foundation Studio', location: 'Ahmedabad — CG Road Studio', discipline: 'housing', difficulty: 'foundation', startsAt: at(4, 10, 30), durationMinutes: 40, seatsTotal: 10, seatsLeft: 10, priceInr: 699, detailIndex: 76, features: ['unit plans', 'core diagrams'], description: 'A gentle foundation crit on unit plans and cores. Every seat is still open on this fresh listing.' },
    { architect: architect._id, title: 'Jaipur Civic Facade Review', location: 'Jaipur — C-Scheme Studio', discipline: 'civic', difficulty: 'practice', startsAt: at(3, 17, 0), durationMinutes: 50, seatsTotal: 14, seatsLeft: 5, priceInr: 999, detailIndex: 95, features: ['facade bays', 'sun studies'], description: 'Beautifully drawn, possibly over-drawn: we check whether every facade line survives budget, dust and maintenance.' },
    { architect: architect2._id, title: 'Goa Interior Monsoon Retrofit', location: 'Goa — Panjim Studio', discipline: 'interior', difficulty: 'masterclass', startsAt: at(6, 16, 0), durationMinutes: 60, seatsTotal: 9, seatsLeft: 7, priceInr: 1399, detailIndex: 58, features: ['wet details', 'ventilation'], description: 'Masterclass retrofit reviews for monsoon country: sills, slopes, mould lines and openings that breathe.' },
    { architect: architect._id, title: 'Coimbatore Housing Portfolio Crit', location: 'Coimbatore — RS Puram Studio', discipline: 'housing', difficulty: 'foundation', startsAt: at(2, 14, 0), durationMinutes: 35, seatsTotal: 16, seatsLeft: 14, priceInr: 599, detailIndex: 71, features: ['portfolio sheets', 'narrative'], description: 'A short, welcoming portfolio crit: sheet order, drawing hierarchy and saying less, clearer.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'booked', scoreAtBooking: 98, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, member: member._id, status: 'briefed', scoreAtBooking: 99, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, member: member._id, status: 'completed', scoreAtBooking: 67, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 60, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, member: member._id, rating: 5, comment: 'Every junction got a buildable answer. The 1:5 sketches alone were worth it.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'Sharp section feedback; I left with a shorter, clearer route diagram.' }
  ]);
  return true;
}
module.exports = seed;

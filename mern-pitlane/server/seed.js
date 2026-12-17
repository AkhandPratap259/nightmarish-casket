const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Heat = require('./models/Heat');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

// Heat dates are computed relative to seed time, so the race calendar
// never goes stale: every seeded heat runs a few days ahead. Grip index
// values are demo data, not live telemetry.
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
};

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, marshal, marshal2, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@pitlane.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredClass: 'rookie', skillLevel: 'club', comfortMinutes: 45 },
    { name: 'Meera Nair', email: 'marshal@pitlane.example', passwordHash: hash, role: 'marshal', city: 'Bengaluru', preferredClass: 'pro', skillLevel: 'elite', comfortMinutes: 120, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Pillai', email: 'arjun@pitlane.example', passwordHash: hash, role: 'marshal', city: 'Hyderabad', preferredClass: 'sprint', skillLevel: 'elite', comfortMinutes: 120, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@pitlane.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredClass: 'rookie', skillLevel: 'club', comfortMinutes: 45 },
    { name: 'Rina Reader', email: 'rina@pitlane.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredClass: 'sprint', skillLevel: 'novice', comfortMinutes: 30 }
  ]);
  const rows = [
    { marshal: marshal._id, title: 'Rookie Grand Prix Under Lights', location: 'Bengaluru — ECR Speedway', kartClass: 'rookie', difficulty: 'novice', startsAt: at(2, 18, 30), durationMinutes: 30, kartsTotal: 12, kartsLeft: 9, priceInr: 899, gripIndex: 82, features: ['floodlights', 'telemetry', 'podium'], description: 'A friendly first grand prix: qualifying, a rolling start and a podium photo under the floodlights. Helmets and race suits included.' },
    { marshal: marshal2._id, title: 'Hyderabad Sprint Shootout', location: 'Hyderabad — Shamshabad Kartdrome', kartClass: 'sprint', difficulty: 'club', startsAt: at(3, 17, 0), durationMinutes: 40, kartsTotal: 10, kartsLeft: 6, priceInr: 1199, gripIndex: 64, features: ['live timing', 'hairpin complex'], description: 'Short, sharp sprint heats on a technical layout. Grip is still building early in the evening, so the first laps reward patience.' },
    { marshal: marshal._id, title: 'Pune Pro Endurance Challenge', location: 'Pune — Hinjawadi Circuit', kartClass: 'pro', difficulty: 'elite', startsAt: at(5, 9, 0), durationMinutes: 90, kartsTotal: 8, kartsLeft: 3, priceInr: 2499, gripIndex: 88, features: ['pit stops', 'team radios', 'telemetry'], description: 'Ninety minutes, mandatory pit stop, pro karts. For drivers who already know where the braking boards live.' },
    { marshal: marshal2._id, title: 'Chennai Coastal Endurance', location: 'Chennai — ECR Karting', kartClass: 'endurance', difficulty: 'club', startsAt: at(7, 8, 0), durationMinutes: 75, kartsTotal: 12, kartsLeft: 10, priceInr: 1799, gripIndex: 42, features: ['sea breeze', 'long straights'], description: 'Sea air and a dusty surface make this the slippery one — honestly scored lower for grip, great for car control.' },
    { marshal: marshal2._id, title: 'Ahmedabad Rookie Morning', location: 'Ahmedabad — GIFT City Track', kartClass: 'rookie', difficulty: 'novice', startsAt: at(4, 10, 0), durationMinutes: 25, kartsTotal: 10, kartsLeft: 10, priceInr: 699, gripIndex: 76, features: ['coaching lap', 'family grid'], description: 'A gentle morning grid with a coaching lap before the start. Every kart still open on this fresh listing.' },
    { marshal: marshal._id, title: 'Jaipur Sunset Sprint', location: 'Jaipur — Pink City Raceway', kartClass: 'sprint', difficulty: 'club', startsAt: at(3, 18, 0), durationMinutes: 35, kartsTotal: 14, kartsLeft: 5, priceInr: 999, gripIndex: 95, features: ['sunset session', 'live timing'], description: 'Golden-hour sprinting on a very grippy surface — fast, but tyres go off if you overdrive the opening laps.' },
    { marshal: marshal2._id, title: 'Goa Monsoon Club Heat', location: 'Goa — Verna Karting', kartClass: 'sprint', difficulty: 'elite', startsAt: at(6, 16, 15), durationMinutes: 45, kartsTotal: 9, kartsLeft: 7, priceInr: 1399, gripIndex: 58, features: ['wet-weather tyres', 'marshal posts'], description: 'Club drivers only: changing grip, wet-weather tyres on standby, and marshals who have seen everything.' },
    { marshal: marshal._id, title: 'Coimbatore Family Rookie Cup', location: 'Coimbatore — Kari Annexe', kartClass: 'rookie', difficulty: 'novice', startsAt: at(2, 11, 0), durationMinutes: 20, kartsTotal: 16, kartsLeft: 14, priceInr: 599, gripIndex: 71, features: ['family grid', 'podium'], description: 'A short, welcoming rookie cup for families and first-timers, with a proper podium at the end.' }
  ];
  const heats = await Heat.create(rows);
  await Booking.create([
    { heat: heats[0]._id, member: member._id, status: 'booked', scoreAtBooking: 98, totalInr: heats[0].priceInr },
    { heat: heats[7]._id, member: member._id, status: 'briefed', scoreAtBooking: 96, totalInr: heats[7].priceInr },
    { heat: heats[2]._id, member: member._id, status: 'completed', scoreAtBooking: 67, totalInr: heats[2].priceInr },
    { heat: heats[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 60, totalInr: heats[1].priceInr }
  ]);
  await Review.create([
    { heat: heats[2]._id, member: member._id, rating: 5, comment: 'Pro karts were superb and the pit stop ran like clockwork.' },
    { heat: heats[1]._id, member: rina._id, rating: 4, comment: 'Slippery first laps, then the grip came to us. Great timing screens.' }
  ]);
  return true;
}
module.exports = seed;

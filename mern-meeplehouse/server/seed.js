const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Booking = require('./models/Booking');
const Review = require('./models/Review');
const at = (days, hour, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute, 0, 0); return d; };
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, meera, arjun, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@meeplehouse.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredGenre: 'strategy', skillLevel: 'regular', comfortMinutes: 90 },
    { name: 'Meera Nair', email: 'host@meeplehouse.example', passwordHash: hash, role: 'host', city: 'Bengaluru', preferredGenre: 'strategy', skillLevel: 'expert', comfortMinutes: 150, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Sethi', email: 'arjun@meeplehouse.example', passwordHash: hash, role: 'host', city: 'Hyderabad', preferredGenre: 'party', skillLevel: 'expert', comfortMinutes: 120, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@meeplehouse.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredGenre: 'strategy', skillLevel: 'regular', comfortMinutes: 90 },
    { name: 'Rina Reader', email: 'rina@meeplehouse.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredGenre: 'party', skillLevel: 'casual', comfortMinutes: 45 }
  ]);
  const rows = [
    { host: meera._id, title: 'Bengaluru Engine-Building Strategy Night', location: 'Bengaluru — Indiranagar Café', genre: 'strategy', difficulty: 'regular', startsAt: at(2, 18, 0), durationMinutes: 90, seatsTotal: 8, seatsLeft: 8, priceInr: 499, complexityIndex: 52, features: ['worker placement', 'engine building', 'teach included'], description: 'A full teach, then ninety minutes of worker placement and engine building at a table of eight. Every seat is open on this fresh listing, and the host keeps the rules questions moving.' },
    { host: arjun._id, title: 'Hyderabad Party Games Chaos Hour', location: 'Hyderabad — Banjara Hills Café', genre: 'party', difficulty: 'casual', startsAt: at(3, 17, 0), durationMinutes: 60, seatsTotal: 12, seatsLeft: 7, priceInr: 299, complexityIndex: 22, features: ['word games', 'drawing games', 'big table'], description: 'Sixty loud minutes of word games, drawing games and accusations of cheating that are mostly jokes. No teach longer than two minutes, by house rule.' },
    { host: meera._id, title: 'Pune Cooperative Campaign: Chapter One', location: 'Pune — Koregaon Park Café', genre: 'cooperative', difficulty: 'expert', startsAt: at(5, 15, 0), durationMinutes: 150, seatsTotal: 6, seatsLeft: 2, priceInr: 799, complexityIndex: 78, features: ['campaign', 'legacy envelopes', 'cooperative'], description: 'Chapter one of a cooperative campaign with sealed envelopes and consequences that carry to the next sitting. Two seats left; the table decides together or falls together.' },
    { host: arjun._id, title: 'Chennai Deduction & Bluffing Clinic', location: 'Chennai — Alwarpet Café', genre: 'deduction', difficulty: 'regular', startsAt: at(7, 16, 30), durationMinutes: 75, seatsTotal: 10, seatsLeft: 9, priceInr: 399, complexityIndex: 44, features: ['social deduction', 'bluffing', 'role cards'], description: 'Learn to lie with a straight face: role cards, timed accusations and a debrief on every tell the table spotted. Beginners get a buddy for the first round.' },
    { host: arjun._id, title: 'Ahmedabad First-Timer Strategy Sampler', location: 'Ahmedabad — CG Road Café', genre: 'strategy', difficulty: 'casual', startsAt: at(4, 11, 0), durationMinutes: 45, seatsTotal: 10, seatsLeft: 10, priceInr: 249, complexityIndex: 38, features: ['gateway games', 'teach included', 'snacks'], description: 'Three gateway strategy games in forty-five minutes, taught one at a time with snacks between rounds. Built for people who think board games means only two famous titles.' },
    { host: meera._id, title: 'Jaipur Social Deduction Mega-Table', location: 'Jaipur — C-Scheme Café', genre: 'deduction', difficulty: 'casual', startsAt: at(3, 19, 0), durationMinutes: 50, seatsTotal: 16, seatsLeft: 5, priceInr: 349, complexityIndex: 18, features: ['mega table', 'hidden roles', 'fast rounds'], description: 'Sixteen chairs, hidden roles and rounds that end before your drink does. Light complexity, heavy suspicion.' },
    { host: arjun._id, title: 'Goa Heavy Euro Marathon', location: 'Goa — Panjim Café', genre: 'strategy', difficulty: 'expert', startsAt: at(6, 14, 0), durationMinutes: 180, seatsTotal: 5, seatsLeft: 4, priceInr: 999, complexityIndex: 92, features: ['heavy euro', 'long teach', 'score pad'], description: 'Three hours, one heavy euro, a teach that respects your intelligence and a score pad that will humble everyone. Not a first game night — an honest warning, in the listing.' },
    { host: meera._id, title: 'Coimbatore Cooperative Family Quest', location: 'Coimbatore — RS Puram Café', genre: 'cooperative', difficulty: 'casual', startsAt: at(2, 11, 30), durationMinutes: 40, seatsTotal: 12, seatsLeft: 11, priceInr: 299, complexityIndex: 41, features: ['family friendly', 'cooperative', 'short quest'], description: 'A forty-minute cooperative quest the whole table wins or loses together. Families welcome; the host scales the difficulty to the youngest player.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'booked', scoreAtBooking: 100, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, member: member._id, status: 'seated', scoreAtBooking: 79, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, member: member._id, status: 'completed', scoreAtBooking: 56, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 79, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, member: member._id, rating: 5, comment: 'We opened the first envelope at the worst possible moment and the whole table gasped. Chapter two cannot come soon enough.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'Chaos, in the best way. The drawing round had strangers crying with laughter in ten minutes.' }
  ]);
  return true;
}
module.exports = seed;

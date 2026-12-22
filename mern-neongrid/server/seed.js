const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Booking = require('./models/Booking');
const Review = require('./models/Review');
const at = (days, hour, minute = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute, 0, 0); return d; };
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [player, meera, arjun, admin, rina] = await User.create([
    { name: 'Demo Player', email: 'player@neongrid.example', passwordHash: hash, role: 'player', city: 'Bengaluru', preferredGenre: 'racing', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Meera Nair', email: 'host@neongrid.example', passwordHash: hash, role: 'host', city: 'Bengaluru', preferredGenre: 'racing', skillLevel: 'pro', comfortMinutes: 180, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Sethi', email: 'arjun@neongrid.example', passwordHash: hash, role: 'host', city: 'Hyderabad', preferredGenre: 'rhythm', skillLevel: 'pro', comfortMinutes: 150, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@neongrid.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredGenre: 'racing', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Rina Reader', email: 'rina@neongrid.example', passwordHash: hash, role: 'player', city: 'Hyderabad', preferredGenre: 'rhythm', skillLevel: 'newcomer', comfortMinutes: 75 }
  ]);
  const rows = [
    { host: meera._id, title: 'Bengaluru Midnight Grand Prix', location: 'Bengaluru — Indiranagar Arcade', genre: 'racing', difficulty: 'regular', startsAt: at(2, 19, 0), durationMinutes: 96, stationsTotal: 24, stationsLeft: 24, priceInr: 349, cabinetIndex: 96, features: ['linked racing cabinets', 'synth set between heats', 'leaderboard'], description: 'Eight linked racing cabinets, a synth set between heats and a leaderboard that resets at midnight. Every station is open on this fresh listing.' },
    { host: arjun._id, title: 'Hyderabad Rhythm Cabinet Social', location: 'Hyderabad — Banjara Hills Arcade', genre: 'rhythm', difficulty: 'newcomer', startsAt: at(3, 17, 30), durationMinutes: 74, stationsTotal: 30, stationsLeft: 18, priceInr: 249, cabinetIndex: 88, features: ['beginner charts', 'two-player pads', 'host coaching'], description: 'Rhythm cabinets with beginner charts and a host who coaches your first full combo. A gentle first arcade night.' },
    { host: meera._id, title: 'Pune Puzzle Stack After Dark', location: 'Pune — Koregaon Park Arcade', genre: 'puzzle', difficulty: 'pro', startsAt: at(5, 20, 0), durationMinutes: 112, stationsTotal: 20, stationsLeft: 6, priceInr: 399, cabinetIndex: 91, features: ['versus puzzle ladder', 'late session', 'winner stays on'], description: 'A versus puzzle ladder after dark, winner stays on. Six stations left; the room stays small on purpose.' },
    { host: arjun._id, title: 'Chennai Versus Cabinet Matinee', location: 'Chennai — Alwarpet Arcade', genre: 'versus', difficulty: 'regular', startsAt: at(7, 15, 0), durationMinutes: 128, stationsTotal: 40, stationsLeft: 32, priceInr: 299, cabinetIndex: 84, features: ['fighting cabinets', 'bracket board', 'spectator rail'], description: 'Head-to-head versus cabinets with a bracket board and a spectator rail for the finals. Bring a rival or meet one there.' },
    { host: arjun._id, title: 'Ahmedabad First-Coin Racing Shorts', location: 'Ahmedabad — CG Road Arcade', genre: 'racing', difficulty: 'newcomer', startsAt: at(4, 11, 0), durationMinutes: 58, stationsTotal: 18, stationsLeft: 18, priceInr: 199, cabinetIndex: 79, features: ['three short heats', 'host introduction', 'tea included'], description: 'Three short racing heats in under an hour, introduced one at a time with tea between rounds. Built for people who think arcades are only for experts.' },
    { host: meera._id, title: 'Jaipur Rhythm Mega-Wall', location: 'Jaipur — C-Scheme Arcade', genre: 'rhythm', difficulty: 'newcomer', startsAt: at(3, 18, 30), durationMinutes: 66, stationsTotal: 50, stationsLeft: 21, priceInr: 229, cabinetIndex: 73, features: ['big screen', 'dance pads', 'fast turnaround'], description: 'Fifty stations, one big screen and rhythm charts that end before your dinner plans do. The cabinets are honestly worn; the music carries it.' },
    { host: arjun._id, title: 'Goa Versus Marathon Cabinet', location: 'Goa — Panjim Arcade', genre: 'versus', difficulty: 'pro', startsAt: at(6, 14, 0), durationMinutes: 186, stationsTotal: 16, stationsLeft: 9, priceInr: 599, cabinetIndex: 97, features: ['near-pristine cabinets', 'two breaks', 'seeded bracket'], description: 'Three hours, one seeded versus bracket, two breaks and cabinets in near-pristine condition. Not a first arcade night — an honest warning, in the listing.' },
    { host: meera._id, title: 'Coimbatore Puzzle Family Morning', location: 'Coimbatore — RS Puram Arcade', genre: 'puzzle', difficulty: 'newcomer', startsAt: at(2, 10, 30), durationMinutes: 82, stationsTotal: 36, stationsLeft: 30, priceInr: 249, cabinetIndex: 90, features: ['family friendly', 'co-op puzzle', 'morning session'], description: 'A morning co-op puzzle session the whole family can follow, with big clear screens at the back. The host keeps the introduction short and funny.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, player: player._id, status: 'reserved', scoreAtBooking: 99, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, player: player._id, status: 'checked-in', scoreAtBooking: 68, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, player: player._id, status: 'completed', scoreAtBooking: 81, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, player: rina._id, status: 'completed', scoreAtBooking: 92, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, player: player._id, rating: 5, comment: 'The final puzzle ladder match silenced the whole room. Winner-stays-on ran longer than planned and nobody minded.' },
    { session: sessions[1]._id, player: rina._id, rating: 4, comment: 'Great rhythm charts and the host coached every beginner. The two-player pads were a lovely surprise.' }
  ]);
  return true;
}
module.exports = seed;

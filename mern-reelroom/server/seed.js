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
    { name: 'Demo Member', email: 'member@reelroom.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredGenre: 'noir', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Meera Nair', email: 'curator@reelroom.example', passwordHash: hash, role: 'curator', city: 'Bengaluru', preferredGenre: 'noir', skillLevel: 'cinephile', comfortMinutes: 180, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Sethi', email: 'arjun@reelroom.example', passwordHash: hash, role: 'curator', city: 'Hyderabad', preferredGenre: 'documentary', skillLevel: 'cinephile', comfortMinutes: 150, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@reelroom.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredGenre: 'noir', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Rina Reader', email: 'rina@reelroom.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredGenre: 'documentary', skillLevel: 'newcomer', comfortMinutes: 75 }
  ]);
  const rows = [
    { curator: meera._id, title: 'Bengaluru Noir Night: Shadows on 35mm', location: 'Bengaluru — Indiranagar Society Hall', genre: 'noir', difficulty: 'regular', startsAt: at(2, 19, 0), durationMinutes: 96, seatsTotal: 24, seatsLeft: 24, priceInr: 349, printIndex: 96, features: ['35mm print', 'curator introduction', 'subtitles'], description: 'A shadow-soaked noir on the society 35mm print, introduced by the curator with ten minutes on why the Venetian-blind lighting still works. Every seat is open on this fresh listing.' },
    { curator: arjun._id, title: 'Hyderabad Documentary: Rivers of the Deccan', location: 'Hyderabad — Banjara Hills Hall', genre: 'documentary', difficulty: 'newcomer', startsAt: at(3, 17, 30), durationMinutes: 74, seatsTotal: 30, seatsLeft: 18, priceInr: 249, printIndex: 88, features: ['director Q and A by video', 'subtitles', 'short before feature'], description: 'A river documentary shot over four monsoons, with a short before the feature and the director joining by video afterwards. A gentle first society screening.' },
    { curator: meera._id, title: 'Pune Animation After Dark', location: 'Pune — Koregaon Park Hall', genre: 'animation', difficulty: 'cinephile', startsAt: at(5, 20, 0), durationMinutes: 112, seatsTotal: 20, seatsLeft: 6, priceInr: 399, printIndex: 91, features: ['hand-drawn programme', 'late show', 'discussion after'], description: 'Hand-drawn animation that was never meant for children, screened late with a discussion after. Six seats left; the room stays small on purpose.' },
    { curator: arjun._id, title: 'Chennai Restored Classic Matinee', location: 'Chennai — Alwarpet Hall', genre: 'classic', difficulty: 'regular', startsAt: at(7, 15, 0), durationMinutes: 128, seatsTotal: 40, seatsLeft: 32, priceInr: 299, printIndex: 84, features: ['restored print', 'interval', 'programme notes'], description: 'A restored classic with an interval and printed programme notes on what the restoration actually changed, frame by frame where it matters.' },
    { curator: arjun._id, title: 'Ahmedabad First-Timer Noir Shorts', location: 'Ahmedabad — CG Road Hall', genre: 'noir', difficulty: 'newcomer', startsAt: at(4, 11, 0), durationMinutes: 58, seatsTotal: 18, seatsLeft: 18, priceInr: 199, printIndex: 79, features: ['three shorts', 'curator introduction', 'tea included'], description: 'Three noir shorts in under an hour, introduced one at a time with tea between reels. Built for people who think film societies are only for experts.' },
    { curator: meera._id, title: 'Jaipur Documentary Mega-Screen', location: 'Jaipur — C-Scheme Hall', genre: 'documentary', difficulty: 'newcomer', startsAt: at(3, 18, 30), durationMinutes: 66, seatsTotal: 50, seatsLeft: 21, priceInr: 229, printIndex: 73, features: ['big screen', 'subtitles', 'fast turnaround'], description: 'Fifty chairs, one big screen and a documentary that ends before your dinner plans do. The print is honestly worn; the film carries it.' },
    { curator: arjun._id, title: 'Goa Restored Classic Marathon', location: 'Goa — Panjim Hall', genre: 'classic', difficulty: 'cinephile', startsAt: at(6, 14, 0), durationMinutes: 186, seatsTotal: 16, seatsLeft: 9, priceInr: 599, printIndex: 97, features: ['near-pristine print', 'two intervals', 'programme notes'], description: 'Three hours, one restored epic, two intervals and a print in near-pristine condition. Not a first screening — an honest warning, in the listing.' },
    { curator: meera._id, title: 'Coimbatore Animation Family Morning', location: 'Coimbatore — RS Puram Hall', genre: 'animation', difficulty: 'newcomer', startsAt: at(2, 10, 30), durationMinutes: 82, seatsTotal: 36, seatsLeft: 30, priceInr: 249, printIndex: 90, features: ['family friendly', 'subtitles', 'morning show'], description: 'A morning animation screening the whole family can follow, with subtitles large enough for the back row. The curator keeps the introduction short and funny.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'reserved', scoreAtBooking: 99, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, member: member._id, status: 'checked-in', scoreAtBooking: 68, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, member: member._id, status: 'completed', scoreAtBooking: 81, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 92, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, member: member._id, rating: 5, comment: 'The hand-drawn storm sequence silenced the whole room. The discussion after ran longer than the interval and nobody minded.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'Beautiful river footage and the director answered every question. The short before it was a lovely surprise.' }
  ]);
  return true;
}
module.exports = seed;

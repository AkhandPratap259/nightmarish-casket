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
    { name: 'Demo Member', email: 'member@petalnoir.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredStyle: 'romantic', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Meera Nair', email: 'florist@petalnoir.example', passwordHash: hash, role: 'florist', city: 'Bengaluru', preferredStyle: 'romantic', skillLevel: 'pro', comfortMinutes: 180, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Sethi', email: 'arjun@petalnoir.example', passwordHash: hash, role: 'florist', city: 'Hyderabad', preferredStyle: 'wild', skillLevel: 'pro', comfortMinutes: 150, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@petalnoir.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredStyle: 'romantic', skillLevel: 'regular', comfortMinutes: 120 },
    { name: 'Rina Reader', email: 'rina@petalnoir.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredStyle: 'wild', skillLevel: 'newcomer', comfortMinutes: 75 }
  ]);
  const rows = [
    { florist: meera._id, title: 'Bengaluru Blush Rose Atelier', location: 'Bengaluru — Indiranagar Atelier', style: 'romantic', difficulty: 'regular', startsAt: at(2, 19, 0), durationMinutes: 96, seatsTotal: 24, seatsLeft: 24, priceInr: 1499, freshnessIndex: 96, features: ['garden roses', 'silk ribbon wrap', 'take-home vase'], description: 'Garden roses in blush and cream, wired and wrapped in silk ribbon at a black marble bench. Every seat is open on this fresh listing, and the vase goes home with you.' },
    { florist: arjun._id, title: 'Hyderabad Wild Meadow Social', location: 'Hyderabad — Banjara Hills Atelier', style: 'wild', difficulty: 'newcomer', startsAt: at(3, 17, 30), durationMinutes: 74, seatsTotal: 30, seatsLeft: 18, priceInr: 999, freshnessIndex: 88, features: ['seasonal wildflowers', 'loose hand-tied wrap', 'florist coaching'], description: 'Loose, meadow-style hand-tied bouquets with seasonal wildflowers and a florist who coaches your first spiral. A gentle first workshop.' },
    { florist: meera._id, title: 'Pune Minimal Stem Study After Dark', location: 'Pune — Koregaon Park Atelier', style: 'minimal', difficulty: 'pro', startsAt: at(5, 20, 0), durationMinutes: 112, seatsTotal: 20, seatsLeft: 6, priceInr: 1799, freshnessIndex: 91, features: ['single-variety stems', 'negative space', 'late session'], description: 'One variety, three stems, all the negative space. A late-evening minimal study; six seats left and the room stays small on purpose.' },
    { florist: arjun._id, title: 'Chennai Ikebana Matinee', location: 'Chennai — Alwarpet Atelier', style: 'ikebana', difficulty: 'regular', startsAt: at(7, 15, 0), durationMinutes: 128, seatsTotal: 40, seatsLeft: 32, priceInr: 1299, freshnessIndex: 84, features: ['kenzan pin frogs', 'line and balance', 'shallow vessels'], description: 'Ikebana line and balance in shallow vessels, with kenzan pin frogs provided. Bring patience; leave with a composition that breathes.' },
    { florist: arjun._id, title: 'Ahmedabad First-Bloom Romantic Shorts', location: 'Ahmedabad — CG Road Atelier', style: 'romantic', difficulty: 'newcomer', startsAt: at(4, 11, 0), durationMinutes: 58, seatsTotal: 18, seatsLeft: 18, priceInr: 799, freshnessIndex: 79, features: ['three short posies', 'florist introduction', 'tea included'], description: 'Three short romantic posies in under an hour, introduced one at a time with tea between rounds. Built for people who think floristry is only for experts.' },
    { florist: meera._id, title: 'Jaipur Wild Colour Wall', location: 'Jaipur — C-Scheme Atelier', style: 'wild', difficulty: 'newcomer', startsAt: at(3, 18, 30), durationMinutes: 66, seatsTotal: 50, seatsLeft: 21, priceInr: 899, freshnessIndex: 73, features: ['big colour wall', 'fast turnaround', 'paper wrap'], description: 'Fifty seats, one big colour wall and wild arrangements that finish before your dinner plans do. The stems are honestly soft; the colour carries it.' },
    { florist: arjun._id, title: 'Goa Ikebana Marathon', location: 'Goa — Panjim Atelier', style: 'ikebana', difficulty: 'pro', startsAt: at(6, 14, 0), durationMinutes: 186, seatsTotal: 16, seatsLeft: 9, priceInr: 2499, freshnessIndex: 97, features: ['market-morning stems', 'two breaks', 'advanced forms'], description: 'Three hours, advanced ikebana forms, two breaks and stems cut that morning. Not a first workshop — an honest warning, in the listing.' },
    { florist: meera._id, title: 'Coimbatore Minimal Family Morning', location: 'Coimbatore — RS Puram Atelier', style: 'minimal', difficulty: 'newcomer', startsAt: at(2, 10, 30), durationMinutes: 82, seatsTotal: 36, seatsLeft: 30, priceInr: 999, freshnessIndex: 90, features: ['family friendly', 'co-op arrangement', 'morning session'], description: 'A morning minimal arrangement the whole family can follow, with big clear stems at the back bench. The florist keeps the introduction short and funny.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'reserved', scoreAtBooking: 99, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, member: member._id, status: 'checked-in', scoreAtBooking: 68, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, member: member._id, status: 'completed', scoreAtBooking: 81, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 92, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, member: member._id, rating: 5, comment: 'Three stems and silence. The negative-space exercise changed how I look at every vase at home.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'Lovely wildflowers and the florist coached every beginner. The loose wrap was a nice surprise.' }
  ]);
  return true;
}
module.exports = seed;

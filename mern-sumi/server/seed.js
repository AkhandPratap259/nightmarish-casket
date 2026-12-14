const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

// Session dates are computed relative to seed time, so the studio calendar
// never goes stale: every seeded session is always a few days ahead.
const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, host, host2, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@sumi.example', passwordHash: hash, role: 'member', city: 'Unnao', skillLevel: 'Beginner', favouriteScripts: ['Kaisho', 'Sumi-e'], comfortMinutes: 90 },
    { name: 'Yuki Tanaka', email: 'host@sumi.example', passwordHash: hash, role: 'host', city: 'Pune', skillLevel: 'Advanced', favouriteScripts: ['Kaisho'], comfortMinutes: 180, ratingAvg: 4, ratingCount: 1 },
    { name: 'Mei Lin', email: 'mei@sumi.example', passwordHash: hash, role: 'host', city: 'Mumbai', skillLevel: 'Advanced', favouriteScripts: ['Sumi-e'], comfortMinutes: 150, ratingAvg: 5, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@sumi.example', passwordHash: hash, role: 'admin', city: 'Delhi', skillLevel: 'Intermediate', favouriteScripts: [], comfortMinutes: 90 },
    { name: 'Rina Reader', email: 'rina@sumi.example', passwordHash: hash, role: 'member', city: 'Pune', skillLevel: 'Intermediate', favouriteScripts: ['Gyosho'], comfortMinutes: 120 }
  ]);
  const rows = [
    { instructor: host._id, title: 'Kaisho Foundations', script: 'Kaisho', city: 'Pune', venue: 'Washi Room, Koregaon Park', level: 'Beginner', durationMinutes: 90, seatsTotal: 12, seatsLeft: 11, priceInr: 899, startsAt: at(3, 10), description: 'Block script from the first vertical stroke: posture, brush hold, and the eight basic strokes on washi.', materials: 'Brush, ink stick, ink stone and washi provided' },
    { instructor: host._id, title: 'Gyosho Flow Practice', script: 'Gyosho', city: 'Mumbai', venue: 'Ink Loft, Bandra', level: 'Intermediate', durationMinutes: 120, seatsTotal: 10, seatsLeft: 9, priceInr: 1199, startsAt: at(5, 11), description: 'Semi-cursive flow: linking strokes without lifting the brush, rhythm drills and a finished phrase piece.' },
    { instructor: host2._id, title: 'Sosho Expressive Strokes', script: 'Sosho', city: 'Delhi', venue: 'Paper House, Hauz Khas', level: 'Advanced', durationMinutes: 150, seatsTotal: 8, seatsLeft: 6, priceInr: 1499, startsAt: at(7, 10), description: 'Grass script at full speed: abbreviation, pressure release and reading expressive cursive forms.' },
    { instructor: host._id, title: 'Sumi-e Landscape Wash', script: 'Sumi-e', city: 'Pune', venue: 'Washi Room, Koregaon Park', level: 'Beginner', durationMinutes: 75, seatsTotal: 14, seatsLeft: 11, priceInr: 799, startsAt: at(4, 16), description: 'Ink-wash mountains and mist: graded ink tones, dry-brush texture and one landscape to take home.' },
    { instructor: host2._id, title: 'Kana Rhythm and Balance', script: 'Kana', city: 'Bengaluru', venue: 'Studio Sumi, Indiranagar', level: 'Intermediate', durationMinutes: 90, seatsTotal: 12, seatsLeft: 11, priceInr: 999, startsAt: at(6, 10), description: 'Hiragana as rhythm: spacing, balance and writing a short poem in a flowing hand.' },
    { instructor: host._id, title: 'Kanji Composition Lab', script: 'Kanji', city: 'Pune', venue: 'Washi Room, Koregaon Park', level: 'Advanced', durationMinutes: 180, seatsTotal: 8, seatsLeft: 5, priceInr: 1699, startsAt: at(9, 9), description: 'Radicals and balance inside complex characters, then composing a large-format piece.' },
    { instructor: host2._id, title: 'Seal Carving Intro', script: 'Seal carving', city: 'Hyderabad', venue: 'Stone and Ink, Jubilee Hills', level: 'All levels', durationMinutes: 60, seatsTotal: 16, seatsLeft: 15, priceInr: 699, startsAt: at(8, 15), description: 'Carve a vermilion seal stamp of your own initial and stamp your finished work, hankō style.', materials: 'Stone blank, carving tools and vermilion paste provided' },
    { instructor: host._id, title: 'Brush Lettering Studio', script: 'Brush lettering', city: 'Mumbai', venue: 'Ink Loft, Bandra', level: 'All levels', durationMinutes: 105, seatsTotal: 10, seatsLeft: 7, priceInr: 1099, startsAt: at(11, 12), description: 'Modern brush lettering with sumi ink: pressure control, letterforms and a poster piece.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'booked', scoreAtBooking: 96, totalInr: sessions[0].priceInr },
    { session: sessions[4]._id, member: member._id, status: 'prepared', scoreAtBooking: 62, totalInr: sessions[4].priceInr },
    { session: sessions[6]._id, member: member._id, status: 'completed', scoreAtBooking: 74, totalInr: sessions[6].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 81, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[6]._id, member: member._id, rating: 5, comment: 'Left with a seal stamp I carved myself. Clear, patient teaching.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'The linking drills finally made Gyosho click.' }
  ]);
  return true;
}
module.exports = seed;

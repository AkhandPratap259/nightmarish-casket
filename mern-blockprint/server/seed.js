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
    { name: 'Demo Member', email: 'member@blockprint.example', passwordHash: hash, role: 'member', city: 'Bengaluru', preferredTechnique: 'risograph', skillLevel: 'practice', comfortMinutes: 90 },
    { name: 'Meera Nair', email: 'printmaker@blockprint.example', passwordHash: hash, role: 'printmaker', city: 'Bengaluru', preferredTechnique: 'risograph', skillLevel: 'masterclass', comfortMinutes: 120, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Sethi', email: 'arjun@blockprint.example', passwordHash: hash, role: 'printmaker', city: 'Hyderabad', preferredTechnique: 'letterpress', skillLevel: 'masterclass', comfortMinutes: 120, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@blockprint.example', passwordHash: hash, role: 'admin', city: 'Bengaluru', preferredTechnique: 'risograph', skillLevel: 'practice', comfortMinutes: 90 },
    { name: 'Rina Reader', email: 'rina@blockprint.example', passwordHash: hash, role: 'member', city: 'Hyderabad', preferredTechnique: 'letterpress', skillLevel: 'foundation', comfortMinutes: 45 }
  ]);
  const rows = [
    { printmaker: meera._id, title: 'Bengaluru Two-Colour Riso Poster Run', location: 'Bengaluru — Indiranagar Press', technique: 'risograph', difficulty: 'foundation', startsAt: at(2, 11, 0), durationMinutes: 60, bedsTotal: 12, bedsLeft: 9, priceInr: 899, coverageIndex: 78, features: ['two drums', 'fluoro pink', 'teal overprint'], description: 'Layer fluoro pink under teal on the two-drum riso and leave with a small poster edition. Misregistration is part of the charm; we show you how to lean into it.' },
    { printmaker: arjun._id, title: 'Hyderabad Letterpress Type Lockup', location: 'Hyderabad — Banjara Hills Press', technique: 'letterpress', difficulty: 'practice', startsAt: at(3, 15, 0), durationMinutes: 90, bedsTotal: 10, bedsLeft: 6, priceInr: 1199, coverageIndex: 64, features: ['wood type', 'lockup', 'proofing'], description: 'Set wood type in a chase, lock it up square, proof, adjust the packing and pull a clean impression. Bring a short line of text you want to see in ink.' },
    { printmaker: meera._id, title: 'Pune Screenprint Masterclass', location: 'Pune — Koregaon Park Press', technique: 'screenprint', difficulty: 'masterclass', startsAt: at(5, 10, 0), durationMinutes: 120, bedsTotal: 8, bedsLeft: 3, priceInr: 2499, coverageIndex: 88, features: ['photo emulsion', 'fine mesh', 'registration'], description: 'Two hours on photo emulsion, fine mesh and tight registration for multi-colour work. For printers who already pull a clean single colour.' },
    { printmaker: arjun._id, title: 'Chennai Etching Plate Clinic', location: 'Chennai — Alwarpet Press', technique: 'etching', difficulty: 'practice', startsAt: at(7, 9, 30), durationMinutes: 75, bedsTotal: 12, bedsLeft: 10, priceInr: 1799, coverageIndex: 42, features: ['copper plate', 'acid bite', 'aquatint'], description: 'An honestly under-inked plate gets diagnosed first: bite times, wiping and aquatint tone before you commit the edition. Copper plate included.' },
    { printmaker: arjun._id, title: 'Ahmedabad Riso Foundation Studio', location: 'Ahmedabad — CG Road Press', technique: 'risograph', difficulty: 'foundation', startsAt: at(4, 10, 30), durationMinutes: 40, bedsTotal: 10, bedsLeft: 10, priceInr: 699, coverageIndex: 76, features: ['single drum', 'colour charts'], description: 'A gentle first riso session: one drum, colour charts and a single-colour print to take home. Every press bed is still open on this fresh listing.' },
    { printmaker: meera._id, title: 'Jaipur Woodtype Poster Press', location: 'Jaipur — C-Scheme Press', technique: 'letterpress', difficulty: 'practice', startsAt: at(3, 17, 0), durationMinutes: 50, bedsTotal: 14, bedsLeft: 5, priceInr: 999, coverageIndex: 95, features: ['woodtype', 'deep impression'], description: 'Big woodtype, heavy impression, ink laid on thick. We check where a deep bite stops being character and starts chewing the paper.' },
    { printmaker: arjun._id, title: 'Goa Screenprint Monsoon Ink Lab', location: 'Goa — Panjim Press', technique: 'screenprint', difficulty: 'masterclass', startsAt: at(6, 16, 0), durationMinutes: 60, bedsTotal: 9, bedsLeft: 7, priceInr: 1399, coverageIndex: 58, features: ['water-based ink', 'humidity control'], description: 'Water-based inks misbehave in monsoon humidity; this lab covers retarders, screen tension and drying racks that actually work in Goa.' },
    { printmaker: meera._id, title: 'Coimbatore Riso Zine Sprint', location: 'Coimbatore — RS Puram Press', technique: 'risograph', difficulty: 'foundation', startsAt: at(2, 14, 0), durationMinutes: 35, bedsTotal: 16, bedsLeft: 14, priceInr: 599, coverageIndex: 71, features: ['zine imposition', 'staple binding'], description: 'Thirty-five minutes from blank sheet to a stapled eight-page riso zine. Imposition explained once, clearly, with a folded dummy in hand.' }
  ];
  const sessions = await Session.create(rows);
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'booked', scoreAtBooking: 98, totalInr: sessions[0].priceInr },
    { session: sessions[7]._id, member: member._id, status: 'proofed', scoreAtBooking: 99, totalInr: sessions[7].priceInr },
    { session: sessions[2]._id, member: member._id, status: 'completed', scoreAtBooking: 69, totalInr: sessions[2].priceInr },
    { session: sessions[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 60, totalInr: sessions[1].priceInr }
  ]);
  await Review.create([
    { session: sessions[2]._id, member: member._id, rating: 5, comment: 'Registration finally clicked. My second colour landed exactly where the first one promised.' },
    { session: sessions[1]._id, member: rina._id, rating: 4, comment: 'Lockup felt fiddly for ten minutes, then the proof pulled clean and deep. Worth it.' }
  ]);
  return true;
}
module.exports = seed;

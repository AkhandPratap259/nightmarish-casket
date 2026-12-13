const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Session = require('./models/Session');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, host, host2, admin] = await User.create([
    { name: 'Demo Member', email: 'member@prisma.example', passwordHash: hash, role: 'member', city: 'Unnao', skillLevel: 'Beginner', favouriteTechniques: ['Lampwork beads', 'Fused panels'], favouriteColours: ['teal', 'amber', 'cobalt'] },
    { name: 'Meera the Glassblower', email: 'host@prisma.example', passwordHash: hash, role: 'host', city: 'Lucknow', skillLevel: 'Advanced', favouriteTechniques: ['Lampwork beads'], favouriteColours: ['teal'], ratingAvg: 4.5, ratingCount: 2 },
    { name: 'Arjun at the Torch', email: 'arjun@prisma.example', passwordHash: hash, role: 'host', city: 'Pune', skillLevel: 'Advanced', favouriteTechniques: ['Borosilicate pendants'], favouriteColours: ['cobalt'], ratingAvg: 5, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@prisma.example', passwordHash: hash, role: 'admin', city: 'Delhi', skillLevel: 'Intermediate', favouriteTechniques: [], favouriteColours: [] }
  ]);
  const rows = [
    { host: host._id, title: 'First beads at the torch', technique: 'Lampwork beads', description: 'Wind molten soft glass onto a mandrel, dot it, encase it, and take home a small set of beads after annealing. Aprons and eye protection provided.', city: 'Lucknow', level: 'Beginner', palette: ['teal', 'amber', 'ivory'], stationsTotal: 6, stationsLeft: 4, priceInr: 1499, startsAt: at(3, 11), durationMins: 150 },
    { host: host._id, title: 'Fused panel, river light', technique: 'Fused panels', description: 'Cut, layer and tack-fuse a small panel in river colours. Your piece is kiln-fired overnight and ready to collect the next day.', city: 'Lucknow', level: 'All levels', palette: ['teal', 'cobalt', 'mint'], stationsTotal: 8, stationsLeft: 8, priceInr: 1199, startsAt: at(5, 10), durationMins: 120 },
    { host: host2._id, title: 'Borosilicate pendants, implosion style', technique: 'Borosilicate pendants', description: 'Implode colour into a clear borosilicate gather and pull a loop for a pendant. Torch time is shared in pairs.', city: 'Pune', level: 'Intermediate', palette: ['cobalt', 'violet', 'clear'], stationsTotal: 5, stationsLeft: 3, priceInr: 2199, startsAt: at(4, 16), durationMins: 180 },
    { host: host2._id, title: 'Marbles: the vortex gather', technique: 'Marbles', description: 'Build a vortex inside a marble mould, punty up, and polish the pontil mark away. Previous torch time helps.', city: 'Pune', level: 'Advanced', palette: ['amber', 'ruby', 'black'], stationsTotal: 4, stationsLeft: 2, priceInr: 2499, startsAt: at(7, 15), durationMins: 180 },
    { host: host._id, title: 'Soft-glass vessels, first gather', technique: 'Soft-glass vessels', description: 'Gather, marver and blow a small vessel at the glory hole with an instructor at your shoulder for every gather.', city: 'Lucknow', level: 'Beginner', palette: ['mint', 'ivory', 'amber'], stationsTotal: 4, stationsLeft: 1, priceInr: 2999, startsAt: at(6, 12), durationMins: 150 },
    { host: host2._id, title: 'Neon bending basics', technique: 'Neon bending', description: 'Bend straight tube over a ribbon burner into a simple word or shape. Filling and electrodes are demonstrated, not hands-on.', city: 'Pune', level: 'Intermediate', palette: ['coral', 'clear', 'cobalt'], stationsTotal: 6, stationsLeft: 6, priceInr: 3499, startsAt: at(9, 17), durationMins: 240 },
    { host: host._id, title: 'Beads: dots, stringers, encasing', technique: 'Lampwork beads', description: 'A second-step bead session: pull stringers, place dots precisely, and encase without trapping bubbles.', city: 'Lucknow', level: 'Intermediate', palette: ['teal', 'coral', 'ivory'], stationsTotal: 6, stationsLeft: 5, priceInr: 1699, startsAt: at(8, 11), durationMins: 150 },
    { host: host2._id, title: 'Fused coasters, confetti glass', technique: 'Fused panels', description: 'Scatter frit and confetti glass into coaster moulds, fuse, and slump. Four coasters per station.', city: 'Pune', level: 'Beginner', palette: ['mint', 'amber', 'coral'], stationsTotal: 10, stationsLeft: 9, priceInr: 899, startsAt: at(10, 10), durationMins: 90 }
  ];
  const sessions = await Session.create(rows);
  // Two seeded bookings so the pipeline and dashboard have real data.
  await Booking.create([
    { session: sessions[0]._id, member: member._id, status: 'shaped', note: 'Teal base with amber dots, please.', totalInr: 1499 },
    { session: sessions[1]._id, member: member._id, status: 'annealing', note: 'River panel for a window ledge.', totalInr: 1199 }
  ]);
  await Session.updateOne({ _id: sessions[0]._id }, { $inc: { stationsLeft: -1 } });
  await Session.updateOne({ _id: sessions[1]._id }, { $inc: { stationsLeft: -1 } });
  await Review.create([
    { session: sessions[0]._id, member: member._id, rating: 5, comment: 'Patient instruction, and my beads survived the annealer beautifully.' }
  ]);
  return true;
}
module.exports = seed;

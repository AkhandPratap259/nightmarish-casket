const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Exchange = require('./models/Exchange');
const Claim = require('./models/Claim');
const Review = require('./models/Review');

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(23, 59, 0, 0); return d; };

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, host, host2, admin] = await User.create([
    { name: 'Demo Member', email: 'member@postmark.example', passwordHash: hash, role: 'member', city: 'Unnao', region: 'North', interests: ['Heritage', 'Railway stations', 'Rivers'], languages: ['English', 'Hindi'] },
    { name: 'Meera the Host', email: 'host@postmark.example', passwordHash: hash, role: 'host', city: 'Lucknow', region: 'North', interests: ['Heritage'], languages: ['English', 'Hindi'], ratingAvg: 4.5, ratingCount: 2 },
    { name: 'Arjun Postmaster', email: 'arjun@postmark.example', passwordHash: hash, role: 'host', city: 'Kochi', region: 'South', interests: ['Rivers'], languages: ['English', 'Malayalam'], ratingAvg: 5, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@postmark.example', passwordHash: hash, role: 'admin', city: 'Delhi', region: 'North', interests: [], languages: ['English'] }
  ]);
  const rows = [
    { host: host._id, title: 'Old-city gates of Lucknow', theme: 'Heritage', description: 'Send a card showing a gate, haveli or old bazaar lane from your town. A line about who built it earns a vermilion seal.', region: 'North', language: 'Hindi', slotsTotal: 6, slotsLeft: 4, postageInr: 25, closesAt: day(6) },
    { host: host._id, title: 'Station nameboards', theme: 'Railway stations', description: 'Photograph or draw your local station nameboard and write the next train you would catch from it.', region: 'North', language: 'English', slotsTotal: 8, slotsLeft: 8, postageInr: 25, closesAt: day(9) },
    { host: host2._id, title: 'Rivers at first light', theme: 'Rivers', description: 'A dawn river, ghat or ferry crossing. Tell us what the water carries past your town.', region: 'South', language: 'English', slotsTotal: 5, slotsLeft: 3, postageInr: 40, closesAt: day(5) },
    { host: host2._id, title: 'Monsoon street food', theme: 'Street food', description: 'Your rain-day snack, drawn or photographed, with the stall keeper’s first name if they agree.', region: 'South', language: 'Malayalam', slotsTotal: 10, slotsLeft: 7, postageInr: 40, closesAt: day(12) },
    { host: host._id, title: 'Botanical corners', theme: 'Botanical', description: 'One tree, courtyard plant or herb patch that matters to you, pressed-leaf optional.', region: 'North', language: 'English', slotsTotal: 4, slotsLeft: 1, postageInr: 30, closesAt: day(3) },
    { host: host2._id, title: 'Bridges people cross daily', theme: 'Bridges', description: 'A working bridge — foot, rail or road — and who crosses it at dawn.', region: 'West', language: 'English', slotsTotal: 6, slotsLeft: 6, postageInr: 35, closesAt: day(14) },
    { host: host._id, title: 'Night markets after nine', theme: 'Night markets', description: 'Lanterns, stalls and the last bus home. Keep it kind and ask before photographing people.', region: 'East', language: 'Hindi', slotsTotal: 8, slotsLeft: 5, postageInr: 30, closesAt: day(10) },
    { host: host2._id, title: 'Festival colours, small scale', theme: 'Festivals', description: 'A neighbourhood-scale celebration — a doorway, a rangoli, a procession corner.', region: 'South', language: 'English', slotsTotal: 12, slotsLeft: 9, postageInr: 45, closesAt: day(16) }
  ];
  const exchanges = await Exchange.create(rows);
  // Two seeded claims so the pipeline and dashboard have real data.
  await Claim.create([
    { exchange: exchanges[0]._id, member: member._id, status: 'written', note: 'Rumi Darwaza at dusk, drawn in ink.', totalInr: 25 },
    { exchange: exchanges[2]._id, member: member._id, status: 'posted', note: 'Sai river at first light.', totalInr: 40 }
  ]);
  await Exchange.updateOne({ _id: exchanges[0]._id }, { $inc: { slotsLeft: -1 } });
  await Exchange.updateOne({ _id: exchanges[2]._id }, { $inc: { slotsLeft: -1 } });
  await Review.create([
    { exchange: exchanges[0]._id, member: member._id, rating: 5, comment: 'Beautiful prompt, and the host replied to every card.' }
  ]);
  return true;
}
module.exports = seed;

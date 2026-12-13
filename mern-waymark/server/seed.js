const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Hike = require('./models/Hike');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d; };

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, host, host2, admin] = await User.create([
    { name: 'Demo Member', email: 'member@waymark.example', passwordHash: hash, role: 'member', city: 'Unnao', skillLevel: 'Beginner', favouriteTerrains: ['Ridge', 'Forest'], comfortKm: 12 },
    { name: 'Kabir the Guide', email: 'host@waymark.example', passwordHash: hash, role: 'host', city: 'Lucknow', skillLevel: 'Advanced', favouriteTerrains: ['Ridge'], comfortKm: 25, ratingAvg: 4.5, ratingCount: 2 },
    { name: 'Sana on the Trail', email: 'sana@waymark.example', passwordHash: hash, role: 'host', city: 'Pune', skillLevel: 'Advanced', favouriteTerrains: ['Alpine'], comfortKm: 30, ratingAvg: 5, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@waymark.example', passwordHash: hash, role: 'admin', city: 'Delhi', skillLevel: 'Intermediate', favouriteTerrains: [], comfortKm: 15 }
  ]);
  const rows = [
    { host: host._id, title: 'Dawn ridge above the reservoir', terrain: 'Ridge', description: 'Climb the service track in the dark, brew tea on the crest, and watch the reservoir turn silver. Headtorches and poles provided; the descent is gentle.', city: 'Lucknow', difficulty: 'Beginner', distanceKm: 8, elevationGainM: 320, spotsTotal: 10, spotsLeft: 8, priceInr: 999, startsAt: at(3, 6), durationMins: 240 },
    { host: host._id, title: 'Sal forest loop, river crossing', terrain: 'Forest', description: 'A shaded loop through sal and teak with one knee-deep river crossing on stepping stones. Birdsong the whole way; bring sandals for the ford.', city: 'Lucknow', difficulty: 'All levels', distanceKm: 11, elevationGainM: 240, spotsTotal: 12, spotsLeft: 12, priceInr: 799, startsAt: at(5, 7), durationMins: 300 },
    { host: host2._id, title: 'Waterfall steps and plunge pool', terrain: 'Waterfall', description: 'Stone steps cut into the ghat wall lead down to a plunge pool you can swim in. The climb back up is the workout — 410 metres of it.', city: 'Pune', difficulty: 'Intermediate', distanceKm: 6.5, elevationGainM: 410, spotsTotal: 8, spotsLeft: 5, priceInr: 1299, startsAt: at(4, 8), durationMins: 270 },
    { host: host2._id, title: 'Alpine meadow traverse', terrain: 'Alpine', description: 'A long traverse across high meadows between two passes, with a packed lunch above the treeline. Previous hill experience required.', city: 'Pune', difficulty: 'Advanced', distanceKm: 18, elevationGainM: 1150, spotsTotal: 6, spotsLeft: 3, priceInr: 2499, startsAt: at(7, 5), durationMins: 540 },
    { host: host._id, title: 'Coastal cliff path at first light', terrain: 'Coastal', description: 'One spot only: a private dawn walk along the laterite cliffs, fishing boats below and the lighthouse at the turn. Breakfast at the harbour after.', city: 'Kochi', difficulty: 'Beginner', distanceKm: 7, elevationGainM: 180, spotsTotal: 1, spotsLeft: 1, priceInr: 1499, startsAt: at(6, 6), durationMins: 210 },
    { host: host2._id, title: 'Canyon floor, echo walls', terrain: 'Canyon', description: 'Descend into a sandstone canyon and walk the shaded floor while the walls throw every sound back at you. Helmets provided for the scramble section.', city: 'Pune', difficulty: 'Intermediate', distanceKm: 13, elevationGainM: 520, spotsTotal: 10, spotsLeft: 10, priceInr: 1799, startsAt: at(9, 7), durationMins: 360 },
    { host: host._id, title: 'Valley of mist morning walk', terrain: 'Valley', description: 'An easy valley floor walk while the mist is still sitting on the fields. Chai at a farmhouse halfway, back before the heat.', city: 'Lucknow', difficulty: 'Beginner', distanceKm: 5, elevationGainM: 150, spotsTotal: 14, spotsLeft: 11, priceInr: 599, startsAt: at(8, 6), durationMins: 180 },
    { host: host2._id, title: 'Desert dune crest, sunset return', terrain: 'Desert', description: 'Walk the crest line of the big dune as the light goes copper, then descend by torchlight to a campfire dinner. Sand gaiters provided.', city: 'Jaisalmer', difficulty: 'Advanced', distanceKm: 9, elevationGainM: 260, spotsTotal: 8, spotsLeft: 6, priceInr: 1999, startsAt: at(10, 16), durationMins: 240 }
  ];
  const hikes = await Hike.create(rows);
  // Two seeded bookings so the pipeline and dashboard have real data.
  await Booking.create([
    { hike: hikes[0]._id, member: member._id, status: 'briefed', note: 'First dawn hike — bringing a camera.', totalInr: 999 },
    { hike: hikes[1]._id, member: member._id, status: 'booked', note: 'Sandals packed for the river crossing.', totalInr: 799 }
  ]);
  await Hike.updateOne({ _id: hikes[0]._id }, { $inc: { spotsLeft: -1 } });
  await Hike.updateOne({ _id: hikes[1]._id }, { $inc: { spotsLeft: -1 } });
  await Review.create([
    { hike: hikes[0]._id, member: member._id, rating: 5, comment: 'Kabir read the weather perfectly and the ridge at dawn was worth every step.' }
  ]);
  return true;
}
module.exports = seed;

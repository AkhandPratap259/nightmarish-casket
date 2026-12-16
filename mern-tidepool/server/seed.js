const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Walk = require('./models/Walk');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

// Walk dates are computed relative to seed time, so the tide calendar
// never goes stale: every seeded walk sets out a few days ahead, timed
// (in the demo data) around its stated tide height.
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
};

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, guide, guide2, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@tidepool.example', passwordHash: hash, role: 'member', city: 'Mumbai', preferredHabitat: 'rockpool', fitnessLevel: 'moderate', comfortMinutes: 120 },
    { name: 'Meera Nair', email: 'guide@tidepool.example', passwordHash: hash, role: 'guide', city: 'Mumbai', preferredHabitat: 'rockpool', fitnessLevel: 'strong', comfortMinutes: 240, ratingAvg: 5, ratingCount: 1 },
    { name: 'Arjun Pillai', email: 'arjun@tidepool.example', passwordHash: hash, role: 'guide', city: 'Kochi', preferredHabitat: 'mangrove', fitnessLevel: 'strong', comfortMinutes: 240, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@tidepool.example', passwordHash: hash, role: 'admin', city: 'Mumbai', preferredHabitat: 'rockpool', fitnessLevel: 'moderate', comfortMinutes: 120 },
    { name: 'Rina Reader', email: 'rina@tidepool.example', passwordHash: hash, role: 'member', city: 'Kochi', preferredHabitat: 'mangrove', fitnessLevel: 'gentle', comfortMinutes: 90 }
  ]);
  const rows = [
    { guide: guide._id, title: 'Haji Ali Rockpools at First Light', location: 'Mumbai — Haji Ali', habitat: 'rockpool', difficulty: 'gentle', startsAt: at(2, 6, 30), durationMinutes: 90, spotsTotal: 12, spotsLeft: 9, priceInr: 650, tideHeightM: 0.5, speciesFocus: ['hermit crabs', 'sea anemones', 'barnacles'], description: 'Basalt pools below the causeway at low tide: anemones open in the first light, hermit crabs trading shells. Reef shoes provided, nothing collected.' },
    { guide: guide2._id, title: 'Kochi Mangrove Boardwalk Safari', location: 'Kochi — Kadamakudy', habitat: 'mangrove', difficulty: 'moderate', startsAt: at(3, 7, 0), durationMinutes: 150, spotsTotal: 10, spotsLeft: 6, priceInr: 900, tideHeightM: 1.1, speciesFocus: ['mudskippers', 'fiddler crabs', 'mangrove snails'], description: 'Boardwalk and mudflat edge through Kadamakudy mangroves: mudskippers on the banks, fiddler crabs waving at the creek mouth.' },
    { guide: guide._id, title: 'Rameswaram Reef-Flat Traverse', location: 'Rameswaram — Pamban', habitat: 'reef-flat', difficulty: 'strong', startsAt: at(5, 5, 45), durationMinutes: 180, spotsTotal: 8, spotsLeft: 3, priceInr: 1400, tideHeightM: 0.7, speciesFocus: ['sea cucumbers', 'cowries', 'reef fish'], description: 'A long, careful traverse of the exposed reef flat: sea cucumbers, cowries and trapped reef fish in the channels. Strong walkers only.' },
    { guide: guide2._id, title: 'Sundarbans Estuary Edge Walk', location: 'Sundarbans — Sajnekhali', habitat: 'estuary', difficulty: 'moderate', startsAt: at(7, 8, 0), durationMinutes: 240, spotsTotal: 12, spotsLeft: 10, priceInr: 1800, tideHeightM: 2.1, speciesFocus: ['mud crabs', 'estuary birds', 'mangrove roots'], description: 'Estuary bank at high water: the pools are covered, so this one is about birds, roots and the tide itself. Honestly scored lower for wading.' },
    { guide: guide2._id, title: 'Goa Laterite Pools Morning', location: 'Goa — Anjuna', habitat: 'rockpool', difficulty: 'moderate', startsAt: at(4, 6, 45), durationMinutes: 120, spotsTotal: 10, spotsLeft: 10, priceInr: 750, tideHeightM: 0.35, speciesFocus: ['shore crabs', 'sea urchins', 'oysters'], description: 'Laterite rockpools at a very low tide: urchins in the deeper bowls, oyster beds along the waterline. Fresh chart, every spot open.' },
    { guide: guide._id, title: 'Puducherry Promenade Pools', location: 'Puducherry — Promenade', habitat: 'rockpool', difficulty: 'gentle', startsAt: at(3, 16, 30), durationMinutes: 75, spotsTotal: 14, spotsLeft: 5, priceInr: 500, tideHeightM: 1.3, speciesFocus: ['limpets', 'chitons', 'small blennies'], description: 'A gentle evening along the promenade rocks: limpets, chitons and blennies in the splash zone as the tide turns.' },
    { guide: guide2._id, title: 'Visakhapatnam Reef Shelf Walk', location: 'Visakhapatnam — Rushikonda', habitat: 'reef-flat', difficulty: 'moderate', startsAt: at(6, 6, 15), durationMinutes: 135, spotsTotal: 9, spotsLeft: 7, priceInr: 1100, tideHeightM: 0.2, speciesFocus: ['starfish', 'sea slugs', 'coralline algae'], description: 'The reef shelf at an extra-low tide: starfish and sea slugs in the remaining channels. Watch every step, the algae is slick.' },
    { guide: guide._id, title: 'Alibaug Mangrove Nursery Stroll', location: 'Alibaug — Kihim', habitat: 'mangrove', difficulty: 'gentle', startsAt: at(2, 17, 0), durationMinutes: 60, spotsTotal: 16, spotsLeft: 14, priceInr: 450, tideHeightM: 0.85, speciesFocus: ['mangrove saplings', 'juvenile fish', 'snails'], description: 'A short, gentle stroll through the Kihim mangrove nursery: saplings, juvenile fish in the shallows, snails on the roots.' }
  ];
  const walks = await Walk.create(rows);
  await Booking.create([
    { walk: walks[0]._id, member: member._id, status: 'booked', scoreAtBooking: 98, totalInr: walks[0].priceInr },
    { walk: walks[7]._id, member: member._id, status: 'checked-in', scoreAtBooking: 79, totalInr: walks[7].priceInr },
    { walk: walks[2]._id, member: member._id, status: 'completed', scoreAtBooking: 67, totalInr: walks[2].priceInr },
    { walk: walks[1]._id, member: rina._id, status: 'completed', scoreAtBooking: 60, totalInr: walks[1].priceInr }
  ]);
  await Review.create([
    { walk: walks[2]._id, member: member._id, rating: 5, comment: 'Reef flat was wide open at that tide. Meera kept us off the coral heads.' },
    { walk: walks[1]._id, member: rina._id, rating: 4, comment: 'Mudskippers everywhere. Boardwalk section is gentle, mudflat is not.' }
  ]);
  return true;
}
module.exports = seed;

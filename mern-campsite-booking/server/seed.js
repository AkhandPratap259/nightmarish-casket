const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Site = require('./models/Site');
const Booking = require('./models/Booking');
const Review = require('./models/Review');
const { addDays, isoDay } = require('./lib/sky');

const PASS = 'StarCamp123!';

function dayOffset(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return addDays(d, n);
}

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash(PASS, 10);
  const [demo, host, tara, dev, ada, priya, arjun, meera, kabir] = await User.create([
    { name: 'Demo Camper', email: 'camper@starcamp.example', passwordHash: hash, role: 'camper', homeBase: 'Unnao' },
    { name: 'Demo Host', email: 'host@starcamp.example', passwordHash: hash, role: 'host', homeBase: 'Leh' },
    { name: 'Tara Host', email: 'tara@starcamp.example', passwordHash: hash, role: 'host', homeBase: 'Kaza' },
    { name: 'Dev Host', email: 'dev@starcamp.example', passwordHash: hash, role: 'host', homeBase: 'Jaisalmer' },
    { name: 'Ada Admin', email: 'admin@starcamp.example', passwordHash: hash, role: 'admin', homeBase: 'Unnao' },
    { name: 'Priya Camper', email: 'priya@starcamp.example', passwordHash: hash, role: 'camper', homeBase: 'Lucknow' },
    { name: 'Arjun Camper', email: 'arjun@starcamp.example', passwordHash: hash, role: 'camper', homeBase: 'Kanpur' },
    { name: 'Meera Camper', email: 'meera@starcamp.example', passwordHash: hash, role: 'camper', homeBase: 'Unnao' },
    { name: 'Kabir Camper', email: 'kabir@starcamp.example', passwordHash: hash, role: 'camper', homeBase: 'Lucknow' }
  ]);

  const sites = await Site.create([
    { name: 'Hanle Astro Camp', location: 'Hanle', state: 'Ladakh', elevationM: 4500, bortle: 1, distanceFromCityKm: 275, pricePerNight: 1499, pitches: 4,
      amenities: ['Telescope deck', 'Heated tents', 'Hot meals', 'Star guide'], description: 'Camp beside the Indian Astronomical Observatory, under one of the darkest skies in the country.', latitude: 32.78, longitude: 78.96, host: host._id, createdBy: host._id },
    { name: 'Spiti Sky Camp', location: 'Kaza', state: 'Himachal Pradesh', elevationM: 3800, bortle: 2, distanceFromCityKm: 200, pricePerNight: 1199, pitches: 5,
      amenities: ['Telescope deck', 'Bonfire', 'Hot meals', 'Yak-wool blankets'], description: 'High desert pitches above Kaza, where the Milky Way rises over the monastery ridge.', latitude: 32.22, longitude: 78.06, host: tara._id, createdBy: tara._id },
    { name: 'Rann Star Dunes', location: 'Dhordo', state: 'Gujarat', elevationM: 15, bortle: 2, distanceFromCityKm: 85, pricePerNight: 999, pitches: 6,
      amenities: ['White-salt walks', 'Folk music', 'Hot meals', 'Binoculars'], description: 'Sleep on the white salt desert while the stars reflect off the Rann.', latitude: 23.83, longitude: 69.58, host: dev._id, createdBy: dev._id },
    { name: 'Nubra Star Camp', location: 'Hunder', state: 'Ladakh', elevationM: 3100, bortle: 1, distanceFromCityKm: 130, pricePerNight: 1299, pitches: 4,
      amenities: ['Telescope deck', 'Camel rides', 'Hot meals', 'Heated tents'], description: 'Dune camping between the Karakoram and the Ladakh ranges, far from any town light.', latitude: 34.55, longitude: 77.47, host: host._id, createdBy: host._id },
    { name: 'Coorg Night Canopy', location: 'Madikeri', state: 'Karnataka', elevationM: 1150, bortle: 3, distanceFromCityKm: 95, pricePerNight: 899, pitches: 5,
      amenities: ['Coffee estate walks', 'Bonfire', 'Hammocks', 'Binoculars'], description: 'Forest-edge pitches inside a coffee estate, with fireflies below and stars above.', latitude: 12.42, longitude: 75.73, host: tara._id, createdBy: tara._id },
    { name: 'Jaisalmer Dune Nights', location: 'Sam', state: 'Rajasthan', elevationM: 225, bortle: 2, distanceFromCityKm: 45, pricePerNight: 799, pitches: 8,
      amenities: ['Camel safari', 'Folk music', 'Hot meals', 'Cultural show'], description: 'Golden dunes an hour out of Jaisalmer, with folk music after the sky goes dark.', latitude: 26.83, longitude: 70.48, host: dev._id, createdBy: dev._id },
    { name: 'Dandeli Forest Sky', location: 'Dandeli', state: 'Karnataka', elevationM: 470, bortle: 4, distanceFromCityKm: 55, pricePerNight: 699, pitches: 6,
      amenities: ['River rafting', 'Bird walks', 'Bonfire', 'Hammocks'], description: 'Riverside forest pitches where hornbills fly by day and the sky opens at night.', latitude: 15.33, longitude: 74.62, host: tara._id, createdBy: tara._id },
    { name: 'Kodaikanal Star Ridge', location: 'Kodaikanal', state: 'Tamil Nadu', elevationM: 2133, bortle: 4, distanceFromCityKm: 75, pricePerNight: 849, pitches: 4,
      amenities: ['Shola walks', 'Telescope deck', 'Hot meals', 'Binoculars'], description: 'Ridge-top pitches above the Palani hills, cool air and a wide southern sky.', latitude: 10.23, longitude: 77.48, host: dev._id, createdBy: dev._id }
  ]);
  const byName = Object.fromEntries(sites.map((s) => [s.name, s]));

  // Seeded bookings also write their reservation onto the site, so the
  // availability strip agrees with the bookings list.
  async function seedBooking(siteName, user, offset, nights, pitchNo, status, guests) {
    const site = byName[siteName];
    const from = dayOffset(offset);
    const to = addDays(from, nights);
    const booking = await Booking.create({
      site: site._id, user: user._id, pitchNo, from, to, nights,
      guests: guests || 2, total: site.pricePerNight * nights, status
    });
    await Site.updateOne({ _id: site._id }, { $push: { reservations: { pitch: pitchNo, from, to, booking: booking._id } } });
    return booking;
  }
  await seedBooking('Hanle Astro Camp', demo, 3, 2, 1, 'booked');
  await seedBooking('Spiti Sky Camp', priya, 5, 3, 2, 'booked');
  await seedBooking('Jaisalmer Dune Nights', arjun, -4, 2, 1, 'completed');
  await seedBooking('Coorg Night Canopy', meera, 0, 1, 1, 'checked-in');

  const reviews = await Review.create([
    { site: byName['Hanle Astro Camp']._id, user: priya._id, rating: 5, comment: 'Saw the Milky Way with the naked eye for the first time. The telescope deck is worth every rupee.' },
    { site: byName['Hanle Astro Camp']._id, user: arjun._id, rating: 5, comment: 'Cold, dark and perfect. The guide pointed out Saturn\'s rings.' },
    { site: byName['Spiti Sky Camp']._id, user: meera._id, rating: 4, comment: 'Incredible sky, blankets were warm. The wind picks up after midnight.' },
    { site: byName['Jaisalmer Dune Nights']._id, user: kabir._id, rating: 4, comment: 'Great music, great dunes. Some glow from the town on the horizon.' },
    { site: byName['Coorg Night Canopy']._id, user: priya._id, rating: 5, comment: 'Fireflies at dusk, stars by nine. The coffee estate walk at dawn is a bonus.' }
  ]);
  // Recompute the stored rating averages from the seeded reviews.
  for (const site of sites) {
    const mine = reviews.filter((r) => r.site.toString() === site._id.toString());
    if (mine.length) {
      await Site.updateOne({ _id: site._id }, {
        ratingAvg: Math.round((mine.reduce((s, r) => s + r.rating, 0) / mine.length) * 10) / 10,
        ratingCount: mine.length
      });
    }
  }
  console.log(`Seeded demo data (9 users, 8 sites, 4 bookings, 5 reviews) — today is ${isoDay(new Date())}`);
  return true;
}
module.exports = seed;

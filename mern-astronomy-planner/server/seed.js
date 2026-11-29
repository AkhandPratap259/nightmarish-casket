require('dotenv').config();
const { connectDB, closeDB } = require('./db');
const User = require('./models/User');
const CelestialObject = require('./models/CelestialObject');
const Session = require('./models/Session');
const ObservationLog = require('./models/ObservationLog');
const Equipment = require('./models/Equipment');

// Well-known catalogue facts only: magnitudes, constellations, RA/Dec are
// approximate published values for these famous objects.
const OBJECTS = [
  { name: 'Jupiter', catalogueId: 'JUPITER', type: 'planet', constellation: 'Taurus', magnitude: -2.7, raHours: 5.5, decDeg: 22.0, bestMonth: 1, description: 'Largest planet; cloud bands and the four Galilean moons visible in small telescopes.', difficulty: 'easy' },
  { name: 'Saturn', catalogueId: 'SATURN', type: 'planet', constellation: 'Aquarius', magnitude: 0.5, raHours: 22.0, decDeg: -11.0, bestMonth: 9, description: 'Ringed planet; rings and Titan visible in modest telescopes.', difficulty: 'easy' },
  { name: 'Mars', catalogueId: 'MARS', type: 'planet', constellation: 'Gemini', magnitude: -0.5, raHours: 7.0, decDeg: 24.0, bestMonth: 1, description: 'The red planet; polar cap and dark markings at opposition.', difficulty: 'easy' },
  { name: 'Andromeda Galaxy', catalogueId: 'M31', type: 'galaxy', constellation: 'Andromeda', magnitude: 3.4, raHours: 0.71, decDeg: 41.27, bestMonth: 10, description: 'Nearest large spiral galaxy, 2.5 million light-years away.', difficulty: 'moderate' },
  { name: 'Orion Nebula', catalogueId: 'M42', type: 'nebula', constellation: 'Orion', magnitude: 4.0, raHours: 5.59, decDeg: -5.39, bestMonth: 1, description: 'Bright star-forming nebula in Orion\'s sword.', difficulty: 'easy' },
  { name: 'Hercules Globular Cluster', catalogueId: 'M13', type: 'cluster', constellation: 'Hercules', magnitude: 5.8, raHours: 16.7, decDeg: 36.46, bestMonth: 6, description: 'Great globular cluster, hundreds of thousands of stars.', difficulty: 'moderate' },
  { name: 'Pleiades', catalogueId: 'M45', type: 'cluster', constellation: 'Taurus', magnitude: 1.6, raHours: 3.78, decDeg: 24.12, bestMonth: 11, description: 'The Seven Sisters open cluster, blue reflection nebulosity.', difficulty: 'easy' },
  { name: 'Lagoon Nebula', catalogueId: 'M8', type: 'nebula', constellation: 'Sagittarius', magnitude: 6.0, raHours: 18.06, decDeg: -24.38, bestMonth: 7, description: 'Emission nebula with an embedded open cluster.', difficulty: 'moderate' },
  { name: 'Whirlpool Galaxy', catalogueId: 'M51', type: 'galaxy', constellation: 'Canes Venatici', magnitude: 8.4, raHours: 13.5, decDeg: 47.2, bestMonth: 5, description: 'Face-on spiral interacting with a companion galaxy.', difficulty: 'challenging' },
  { name: 'Pinwheel Galaxy', catalogueId: 'M101', type: 'galaxy', constellation: 'Ursa Major', magnitude: 7.9, raHours: 14.05, decDeg: 54.35, bestMonth: 5, description: 'Large face-on spiral, best under dark skies.', difficulty: 'challenging' },
  { name: 'Sombrero Galaxy', catalogueId: 'M104', type: 'galaxy', constellation: 'Virgo', magnitude: 8.0, raHours: 12.67, decDeg: -11.62, bestMonth: 5, description: 'Edge-on spiral with a prominent dust lane.', difficulty: 'challenging' },
  { name: 'Ring Nebula', catalogueId: 'M57', type: 'nebula', constellation: 'Lyra', magnitude: 8.8, raHours: 18.89, decDeg: 33.03, bestMonth: 7, description: 'Planetary nebula, a smoke-ring in the eyepiece.', difficulty: 'moderate' },
  { name: 'Dumbbell Nebula', catalogueId: 'M27', type: 'nebula', constellation: 'Vulpecula', magnitude: 7.5, raHours: 19.99, decDeg: 22.72, bestMonth: 8, description: 'Bright planetary nebula, dumbbell shaped.', difficulty: 'moderate' },
  { name: 'Wild Duck Cluster', catalogueId: 'M11', type: 'cluster', constellation: 'Scutum', magnitude: 6.3, raHours: 18.85, decDeg: -6.27, bestMonth: 8, description: 'Rich open cluster, one of the finest in the sky.', difficulty: 'moderate' },
  { name: 'Sagittarius Globular Cluster', catalogueId: 'M22', type: 'cluster', constellation: 'Sagittarius', magnitude: 5.1, raHours: 18.6, decDeg: -23.9, bestMonth: 7, description: 'Bright globular cluster near the teapot of Sagittarius.', difficulty: 'easy' },
  { name: 'Scorpius Globular Cluster', catalogueId: 'M4', type: 'cluster', constellation: 'Scorpius', magnitude: 5.9, raHours: 16.39, decDeg: -26.52, bestMonth: 6, description: 'Loose globular cluster near Antares.', difficulty: 'moderate' },
  { name: 'Beehive Cluster', catalogueId: 'M44', type: 'cluster', constellation: 'Cancer', magnitude: 3.7, raHours: 8.67, decDeg: 19.98, bestMonth: 3, description: 'Bright open cluster, a naked-eye smudge in Cancer.', difficulty: 'easy' },
  { name: 'Leo Triplet Galaxy M65', catalogueId: 'M65', type: 'galaxy', constellation: 'Leo', magnitude: 9.3, raHours: 11.31, decDeg: 13.09, bestMonth: 4, description: 'Spiral galaxy in the Leo Triplet, with M66 nearby.', difficulty: 'challenging' },
  { name: 'Leo Triplet Galaxy M66', catalogueId: 'M66', type: 'galaxy', constellation: 'Leo', magnitude: 8.9, raHours: 11.34, decDeg: 12.99, bestMonth: 4, description: 'Spiral galaxy in the Leo Triplet, with M65 nearby.', difficulty: 'challenging' },
  { name: 'Sirius', catalogueId: 'SIRIUS', type: 'star', constellation: 'Canis Major', magnitude: -1.46, raHours: 6.75, decDeg: -16.72, bestMonth: 2, description: 'Brightest star in the night sky.', difficulty: 'easy' },
  { name: 'Vega', catalogueId: 'VEGA', type: 'star', constellation: 'Lyra', magnitude: 0.03, raHours: 18.62, decDeg: 38.78, bestMonth: 7, description: 'Bright summer star, standard for magnitude zero.', difficulty: 'easy' },
  { name: 'Betelgeuse', catalogueId: 'BETELGEUSE', type: 'star', constellation: 'Orion', magnitude: 0.5, raHours: 5.92, decDeg: 7.41, bestMonth: 1, description: 'Red supergiant marking Orion\'s shoulder.', difficulty: 'easy' },
  { name: 'Rigel', catalogueId: 'RIGEL', type: 'star', constellation: 'Orion', magnitude: 0.13, raHours: 5.24, decDeg: -8.2, bestMonth: 1, description: 'Blue supergiant at Orion\'s foot.', difficulty: 'easy' },
  { name: 'Polaris', catalogueId: 'POLARIS', type: 'star', constellation: 'Ursa Minor', magnitude: 1.98, raHours: 2.53, decDeg: 89.26, bestMonth: 12, description: 'The North Star, almost above the celestial north pole.', difficulty: 'easy' },
  { name: 'Arcturus', catalogueId: 'ARCTURUS', type: 'star', constellation: 'Bootes', magnitude: -0.05, raHours: 14.26, decDeg: 19.18, bestMonth: 5, description: 'Orange giant, brightest star in the northern sky.', difficulty: 'easy' },
  { name: 'Antares', catalogueId: 'ANTARES', type: 'star', constellation: 'Scorpius', magnitude: 1.09, raHours: 16.49, decDeg: -26.43, bestMonth: 6, description: 'Red supergiant, the heart of the Scorpion.', difficulty: 'easy' }
];

async function seed(opts = {}) {
  await connectDB();
  await Promise.all([User.deleteMany({}), CelestialObject.deleteMany({}), Session.deleteMany({}), ObservationLog.deleteMany({}), Equipment.deleteMany({})]);
  const objects = await CelestialObject.insertMany(OBJECTS);
  const byId = (id) => objects.find((o) => o.catalogueId === id);
  const demo = await User.create({ name: 'Demo Observer', email: 'demo@astrolog.example', password: 'AstroLog123!', role: 'observer', latitude: 28.6, experienceLevel: 'intermediate' });
  await User.create({ name: 'Admin', email: 'admin@astrolog.example', password: 'AstroLog123!', role: 'admin', latitude: 28.6, experienceLevel: 'advanced' });
  await Equipment.insertMany([
    { user: demo._id, name: '8-inch Dobsonian', type: 'telescope', apertureMm: 203, focalLengthMm: 1200, notes: 'Main deep-sky scope' },
    { user: demo._id, name: '25mm Plossl eyepiece', type: 'eyepiece', focalLengthMm: 25, notes: 'Low-power wide views' },
    { user: demo._id, name: 'UHC filter', type: 'filter', notes: 'Nebula contrast booster' }
  ]);
  const tomorrow = new Date(Date.now() + 86400000); tomorrow.setHours(20, 0, 0, 0);
  const nextWeek = new Date(Date.now() + 7 * 86400000); nextWeek.setHours(20, 0, 0, 0);
  const s1 = await Session.create({ user: demo._id, date: tomorrow, locationName: 'Rooftop, Delhi', latitude: 28.6, longitude: 77.2, status: 'planned', targets: [{ object: byId('M31')._id, notes: 'Try averted vision' }, { object: byId('M45')._id, notes: 'Wide field' }] });
  await Session.create({ user: demo._id, date: nextWeek, locationName: 'Dark site outside town', latitude: 28.4, longitude: 77.0, status: 'planned', targets: [{ object: byId('M42')._id }, { object: byId('M13')._id }] });
  const yesterday = new Date(Date.now() - 86400000);
  await ObservationLog.insertMany([
    { user: demo._id, session: s1._id, object: byId('M42')._id, date: yesterday, seeing: 4, transparency: 4, rating: 5, notes: 'Trapezium clearly split; nebulosity filled the field.', equipmentUsed: '8-inch Dobsonian' },
    { user: demo._id, object: byId('JUPITER')._id, date: yesterday, seeing: 3, transparency: 3, rating: 4, notes: 'Two cloud belts and three moons visible.', equipmentUsed: '8-inch Dobsonian' }
  ]);
  console.log(`Seeded ${objects.length} objects, demo user demo@astrolog.example / AstroLog123!, admin admin@astrolog.example`);
  if (opts.close !== false) await closeDB();
}
if (require.main === module) seed().catch((e) => { console.error(e); process.exit(1); });
module.exports = { seed, OBJECTS };

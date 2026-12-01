const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Station = require('./models/Station');
const Show = require('./models/Show');
const Request = require('./models/Request');
const Episode = require('./models/Episode');

// Demo accounts — password for all three is Airwave123!
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('Airwave123!', 10);

  const manager = await User.create({
    name: 'Meera Nair', email: 'manager@airwave.example', passwordHash: hash,
    role: 'manager', tagline: 'Station manager, Radio Azamgarh'
  });
  const presenter = await User.create({
    name: 'Arjun Verma', email: 'presenter@airwave.example', passwordHash: hash,
    role: 'presenter', tagline: 'Host of The Morning Frequency'
  });
  const presenter2 = await User.create({
    name: 'Sana Sheikh', email: 'sana@airwave.example', passwordHash: hash,
    role: 'presenter', tagline: 'Host of Nightshift Vinyl'
  });
  const listener = await User.create({
    name: 'Rohan Gupta', email: 'listener@airwave.example', passwordHash: hash,
    role: 'listener'
  });

  const azamgarh = await Station.create({
    name: 'Radio Azamgarh', callSign: 'RAZM', frequency: '98.4 FM',
    city: 'Azamgarh', tagline: 'The town’s own frequency — music, talk and local voices.',
    format: 'Community', colour: '#33ff66', owner: manager._id
  });
  const river = await Station.create({
    name: 'Riverbend FM', callSign: 'RVBN', frequency: '91.2 FM',
    city: 'Riverbend', tagline: 'Late-night records and river-town stories.',
    format: 'Music', colour: '#ffb000', owner: manager._id
  });

  // Weekly schedule for Radio Azamgarh. Times are minutes after midnight.
  // 480 = 08:00, 600 = 10:00, 720 = 12:00, 1020 = 17:00, 1260 = 21:00,
  // 1320 = 22:00, 60 = 01:00 (overnight show ends 01:00).
  const shows = [
    { station: azamgarh._id, title: 'The Morning Frequency', presenter: presenter._id, presenterName: 'Arjun Verma', dayOfWeek: 1, startMin: 480, endMin: 600, genre: 'Morning talk', description: 'News from the town, weather, and the first records of the day.' },
    { station: azamgarh._id, title: 'The Morning Frequency', presenter: presenter._id, presenterName: 'Arjun Verma', dayOfWeek: 3, startMin: 480, endMin: 600, genre: 'Morning talk', description: 'News from the town, weather, and the first records of the day.' },
    { station: azamgarh._id, title: 'The Morning Frequency', presenter: presenter._id, presenterName: 'Arjun Verma', dayOfWeek: 5, startMin: 480, endMin: 600, genre: 'Morning talk', description: 'News from the town, weather, and the first records of the day.' },
    { station: azamgarh._id, title: 'Midday Melodies', presenter: presenter2._id, presenterName: 'Sana Sheikh', dayOfWeek: 1, startMin: 720, endMin: 840, genre: 'Film music', description: 'Listener requests and film songs through the lunch hour.' },
    { station: azamgarh._id, title: 'Midday Melodies', presenter: presenter2._id, presenterName: 'Sana Sheikh', dayOfWeek: 4, startMin: 720, endMin: 840, genre: 'Film music', description: 'Listener requests and film songs through the lunch hour.' },
    { station: azamgarh._id, title: 'Campus Hour', presenter: presenter._id, presenterName: 'Arjun Verma', dayOfWeek: 2, startMin: 1020, endMin: 1140, genre: 'Student talk', description: 'Students from the town’s colleges take the mic.' },
    { station: azamgarh._id, title: 'Evening Raga', presenter: presenter2._id, presenterName: 'Sana Sheikh', dayOfWeek: 5, startMin: 1020, endMin: 1140, genre: 'Classical', description: 'An hour of Hindustani classical, introduced track by track.' },
    { station: azamgarh._id, title: 'Nightshift Vinyl', presenter: presenter2._id, presenterName: 'Sana Sheikh', dayOfWeek: 6, startMin: 1320, endMin: 60, genre: 'Vinyl / retro', description: 'Records played start to finish, Saturday night into Sunday morning.' },
    { station: river._id, title: 'Riverbend Breakfast', presenter: presenter._id, presenterName: 'Arjun Verma', dayOfWeek: 6, startMin: 420, endMin: 540, genre: 'Folk', description: 'Folk songs and river-town news to start the weekend.' },
    { station: river._id, title: 'The Request Line', presenter: presenter2._id, presenterName: 'Sana Sheikh', dayOfWeek: 0, startMin: 1080, endMin: 1200, genre: 'Requests', description: 'Two hours of nothing but listener requests, voted live.' }
  ];
  const created = await Show.insertMany(shows);

  const morning = created[0];
  const requests = [
    { station: azamgarh._id, show: morning._id, title: 'Chaiyya Chaiyya', artist: 'A. R. Rahman', genre: 'Film music', dedication: 'For the morning bus crowd.', requestedBy: listener._id, requesterName: 'Rohan Gupta', votes: [listener._id, presenter._id] },
    { station: azamgarh._id, show: morning._id, title: 'Yeh Jo Des Hai Tera', artist: 'A. R. Rahman', genre: 'Film music', dedication: '', requestedBy: presenter._id, requesterName: 'Arjun Verma', votes: [presenter._id] },
    { station: azamgarh._id, show: morning._id, title: 'Tum Hi Ho', artist: 'Arijit Singh', genre: 'Film music', dedication: 'For Sana, who asked for it twice.', requestedBy: listener._id, requesterName: 'Rohan Gupta', votes: [listener._id] },
    { station: azamgarh._id, show: morning._id, title: 'Kun Faya Kun', artist: 'A. R. Rahman', genre: 'Sufi', dedication: '', requestedBy: presenter2._id, requesterName: 'Sana Sheikh', votes: [presenter2._id, listener._id, presenter._id], status: 'played', playedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) },
    { station: river._id, show: null, title: 'Panchhi Nadiya', artist: 'Indian Ocean', genre: 'Folk', dedication: 'For the riverbank walkers.', requestedBy: listener._id, requesterName: 'Rohan Gupta', votes: [listener._id] }
  ];
  await Request.insertMany(requests);

  await Episode.create({
    station: azamgarh._id, show: morning._id, showTitle: 'The Morning Frequency',
    presenterName: 'Arjun Verma', airedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    durationMin: 120, notes: 'Town council interview ran long; two requests carried to tomorrow.',
    playedRequests: [{ title: 'Kun Faya Kun', artist: 'A. R. Rahman', votes: 3 }],
    listenerCount: 214
  });

  return true;
}

module.exports = seed;

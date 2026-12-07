const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Court = require('./models/Court');
const Booking = require('./models/Booking');
const Game = require('./models/Game');
const Team = require('./models/Team');
const PASS = 'RallyPoint123!';
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash(PASS, 10);
  const [demo, priya, arjun, meera, kabir, sana, dev, nia, ollie, ada] = await User.create([
    { name: 'Demo Player', email: 'player@rallypoint.example', passwordHash: hash, role: 'player', skill: 72, stamina: 68, position: 'MF', experience: 'regular', gamesPlayed: 14 },
    { name: 'Priya Player', email: 'priya@rallypoint.example', passwordHash: hash, role: 'player', skill: 81, stamina: 74, position: 'FW', experience: 'veteran', gamesPlayed: 31 },
    { name: 'Arjun Player', email: 'arjun@rallypoint.example', passwordHash: hash, role: 'player', skill: 58, stamina: 82, position: 'DF', experience: 'rookie', gamesPlayed: 3 },
    { name: 'Meera Player', email: 'meera@rallypoint.example', passwordHash: hash, role: 'player', skill: 77, stamina: 61, position: 'GK', experience: 'veteran', gamesPlayed: 26 },
    { name: 'Kabir Player', email: 'kabir@rallypoint.example', passwordHash: hash, role: 'player', skill: 64, stamina: 70, position: 'PG', experience: 'regular', gamesPlayed: 9 },
    { name: 'Sana Player', email: 'sana@rallypoint.example', passwordHash: hash, role: 'player', skill: 69, stamina: 66, position: 'SG', experience: 'regular', gamesPlayed: 11 },
    { name: 'Dev Player', email: 'dev@rallypoint.example', passwordHash: hash, role: 'player', skill: 55, stamina: 88, position: 'DF', experience: 'rookie', gamesPlayed: 2 },
    { name: 'Nia Player', email: 'nia@rallypoint.example', passwordHash: hash, role: 'player', skill: 84, stamina: 59, position: 'C', experience: 'veteran', gamesPlayed: 34 },
    { name: 'Ollie Organiser', email: 'organiser@rallypoint.example', passwordHash: hash, role: 'organiser', skill: 66, stamina: 70, position: 'MF', experience: 'regular', gamesPlayed: 18 },
    { name: 'Ada Admin', email: 'admin@rallypoint.example', passwordHash: hash, role: 'admin', skill: 70, stamina: 65, position: 'ALL', experience: 'veteran', gamesPlayed: 22 }
  ]);
  const courts = await Court.create([
    { name: 'Riverside 5s Arena', venue: 'Riverside Sports Hub', sport: 'football5', surface: '3G turf', pricePerHour: 600, capacity: 10, indoor: false, area: 'Riverside', description: 'Floodlit 5-a-side pitch with rebound boards and a proper warm-up strip.', tags: ['floodlit', '5-a-side'], createdBy: ollie._id },
    { name: 'Riverside Court 2', venue: 'Riverside Sports Hub', sport: 'football5', surface: '3G turf', pricePerHour: 500, capacity: 10, indoor: false, area: 'Riverside', description: 'The second 5s pitch — same turf, slightly shorter run-offs.', tags: ['5-a-side'], createdBy: ollie._id },
    { name: 'Hoop House Main', venue: 'Hoop House', sport: 'basketball', surface: 'Indoor hardwood', pricePerHour: 800, capacity: 10, indoor: true, area: 'Old Mill Quarter', description: 'Full court, sprung maple floor, glass backboards and a scoreboard that works.', tags: ['indoor', 'full court'], createdBy: ollie._id },
    { name: 'Hoop House Side', venue: 'Hoop House', sport: 'basketball', surface: 'Outdoor concrete', pricePerHour: 400, capacity: 10, indoor: false, area: 'Old Mill Quarter', description: 'Outdoor half-court with chain nets. Bring your own ball on Sundays.', tags: ['outdoor', 'half court'], createdBy: ollie._id },
    { name: 'Shuttle Central 1', venue: 'Shuttle Central', sport: 'badminton', surface: 'Indoor synthetic', pricePerHour: 300, capacity: 4, indoor: true, area: 'Station Road', description: 'Tournament-grade synthetic mat, good light, no draughts.', tags: ['indoor', 'doubles'], createdBy: ollie._id },
    { name: 'Shuttle Central 2', venue: 'Shuttle Central', sport: 'badminton', surface: 'Indoor synthetic', pricePerHour: 300, capacity: 4, indoor: true, area: 'Station Road', description: 'Second hall, same mats — the ladder night court.', tags: ['indoor', 'ladder'], createdBy: ollie._id },
    { name: 'Baseline Tennis Club', venue: 'Baseline Tennis Club', sport: 'tennis', surface: 'Clay', pricePerHour: 700, capacity: 4, indoor: false, area: 'Green Lane', description: 'Red clay, freshly dragged every morning. Rackets to hire at the hut.', tags: ['clay', 'singles'], createdBy: ollie._id },
    { name: 'Nets & Willow', venue: 'Nets & Willow', sport: 'cricket', surface: 'Turf nets', pricePerHour: 450, capacity: 12, indoor: false, area: 'Meadow End', description: 'Three turf nets with a bowling machine on request.', tags: ['nets', 'bowling machine'], createdBy: ollie._id }
  ]);
  const riverside = courts[0], shuttle1 = courts[4], hoopMain = courts[2];
  await Booking.create([
    { court: riverside._id, user: demo._id, date: '2026-12-11', startHour: 19, players: 10, price: 600, status: 'confirmed', notes: 'Friday night 5s — Reds vs Blues' },
    { court: shuttle1._id, user: priya._id, date: '2026-12-12', startHour: 9, players: 4, price: 300, status: 'confirmed', notes: 'Doubles ladder, round 3' }
  ]);
  const games = await Game.create([
    { title: 'Friday Night 5s', sport: 'football5', court: riverside._id, date: '2026-12-11', startHour: 19, maxPlayers: 10, level: 'casual', createdBy: ollie._id, players: [{ user: demo._id }, { user: priya._id }, { user: arjun._id }, { user: meera._id }, { user: kabir._id }] },
    { title: 'Sunday Run — Hoops', sport: 'basketball', court: hoopMain._id, date: '2026-12-13', startHour: 18, maxPlayers: 10, level: 'competitive', createdBy: ollie._id, players: [{ user: kabir._id }, { user: sana._id }, { user: nia._id }, { user: demo._id }] },
    { title: 'Badminton Doubles Ladder', sport: 'badminton', court: shuttle1._id, date: '2026-12-12', startHour: 9, maxPlayers: 4, level: 'competitive', createdBy: priya._id, players: [{ user: priya._id }, { user: sana._id }] }
  ]);
  await Team.create([
    { game: games[0]._id, name: 'Reds', colour: 'red', createdBy: ollie._id, lineup: [
      { player: meera._id, position: 'GK' }, { player: arjun._id, position: 'DF' }, { player: demo._id, position: 'MF' }
    ] },
    { game: games[0]._id, name: 'Blues', colour: 'blue', createdBy: ollie._id, lineup: [
      { player: priya._id, position: 'FW' }, { player: kabir._id, position: 'DF' }
    ] }
  ]);
  return true;
}
module.exports = seed;

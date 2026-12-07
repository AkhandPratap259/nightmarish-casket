const express = require('express');
const Court = require('../models/Court');
const Booking = require('../models/Booking');
const Game = require('../models/Game');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { computeBalance } = require('../lib/balance');
const router = express.Router();
router.get('/analytics', auth, async (req, res) => {
  const [courts, bookings, games, users] = await Promise.all([
    Court.find(), Booking.find().populate('court', 'name').populate('user', 'name'), Game.find().populate('court', 'name'), User.find().select('-passwordHash')
  ]);
  const bySport = {};
  for (const c of courts) bySport[c.sport] = (bySport[c.sport] || 0) + 1;
  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const revenue = confirmed.reduce((s, b) => s + (b.price || 0), 0);
  const board = users.map((u) => {
    const mine = bookings.filter((b) => String(b.user?._id) === String(u._id));
    const played = games.filter((g) => g.players.some((p) => String(p.user) === String(u._id))).length;
    return { id: u._id, name: u.name, role: u.role, skill: u.skill, games: (u.gamesPlayed || 0) + played, bookings: mine.length };
  }).sort((a, b) => b.games - a.games);
  const upcoming = games.filter((g) => g.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => (a.date + a.startHour) < (b.date + b.startHour) ? -1 : 1).slice(0, 5).map((g) => ({ id: g._id, title: g.title, sport: g.sport, date: g.date, startHour: g.startHour, court: g.court?.name, players: g.players.length, maxPlayers: g.maxPlayers }));
  res.json({
    courts: courts.length, confirmedBookings: confirmed.length, revenue,
    openGames: games.filter((g) => g.status === 'open').length, players: users.filter((u) => u.role === 'player').length,
    bySport, leaderboard: board.slice(0, 5), upcoming,
    recent: bookings.slice(-5).reverse().map((b) => ({ id: b._id, court: b.court?.name, user: b.user?.name, date: b.date, startHour: b.startHour, status: b.status }))
  });
});
module.exports = router;

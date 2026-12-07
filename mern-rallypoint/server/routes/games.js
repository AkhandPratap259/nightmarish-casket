const express = require('express');
const Game = require('../models/Game');
const Court = require('../models/Court');
const Team = require('../models/Team');
const { auth } = require('../middleware/auth');
const { computeBalance, autoSplit, POSITIONS } = require('../lib/balance');
const router = express.Router();
router.get('/', async (req, res) => {
  const q = {};
  if (req.query.sport) q.sport = req.query.sport;
  if (req.query.status) q.status = req.query.status;
  if (req.query.from) q.date = { $gte: req.query.from };
  const games = await Game.find(q).populate('court', 'name venue sport').populate('createdBy', 'name').populate('players.user', 'name skill stamina position experience').sort({ date: 1, startHour: 1 });
  res.json(games);
});
router.get('/:id', async (req, res) => {
  const game = await Game.findById(req.params.id).populate('court', 'name venue sport surface pricePerHour').populate('createdBy', 'name').populate('players.user', 'name skill stamina position experience gamesPlayed');
  if (!game) return res.status(404).json({ message: 'Game not found' });
  const teams = await Team.find({ game: game._id }).populate('lineup.player', 'name skill stamina position experience');
  const withBalance = teams.map((t) => ({ ...t.toObject(), balance: computeBalance(t.lineup, game.sport) }));
  res.json({ ...game.toObject(), teams: withBalance, positions: POSITIONS[game.sport] || [] });
});
router.post('/', auth, async (req, res) => {
  const { title, sport, court: courtId, date, startHour, maxPlayers, level } = req.body || {};
  if (!title || !sport || !courtId || !date || startHour === undefined) return res.status(400).json({ message: 'Title, sport, court, date and start hour are required' });
  if (!POSITIONS[sport]) return res.status(400).json({ message: 'That sport is not offered here' });
  const court = await Court.findById(courtId);
  if (!court) return res.status(404).json({ message: 'Court not found' });
  if (court.sport !== sport) return res.status(400).json({ message: `This court is for ${court.sport}, not ${sport}` });
  const hour = Number(startHour);
  if (!Number.isInteger(hour) || hour < 7 || hour > 21) return res.status(400).json({ message: 'Start hour must be between 07:00 and 21:00' });
  const max = Math.max(2, Math.min(22, Number(maxPlayers) || 10));
  const game = await Game.create({ title: title.trim(), sport, court: court._id, date, startHour: hour, maxPlayers: max, level: level === 'competitive' ? 'competitive' : 'casual', createdBy: req.user.id, players: [{ user: req.user.id }] });
  const full = await Game.findById(game._id).populate('court', 'name venue sport').populate('players.user', 'name skill stamina position experience');
  req.app.get('io').to('rallypoint').emit('game:created', { id: full._id, title: full.title, sport: full.sport });
  res.status(201).json(full);
});
router.post('/:id/join', auth, async (req, res) => {
  const game = await Game.findById(req.params.id);
  if (!game) return res.status(404).json({ message: 'Game not found' });
  if (game.status !== 'open') return res.status(409).json({ message: `This game is ${game.status}` });
  if (game.players.some((p) => String(p.user) === req.user.id)) return res.status(409).json({ message: 'You are already in this game' });
  if (game.players.length >= game.maxPlayers) return res.status(409).json({ message: 'This game is full' });
  game.players.push({ user: req.user.id });
  if (game.players.length >= game.maxPlayers) game.status = 'full';
  await game.save();
  const full = await Game.findById(game._id).populate('court', 'name venue sport').populate('players.user', 'name skill stamina position experience');
  req.app.get('io').to('rallypoint').emit('game:joined', { id: game._id, players: full.players.length });
  res.json(full);
});
router.post('/:id/leave', auth, async (req, res) => {
  const game = await Game.findById(req.params.id);
  if (!game) return res.status(404).json({ message: 'Game not found' });
  const before = game.players.length;
  game.players = game.players.filter((p) => String(p.user) !== req.user.id);
  if (game.players.length === before) return res.status(409).json({ message: 'You are not in this game' });
  if (game.status === 'full') game.status = 'open';
  await game.save();
  const full = await Game.findById(game._id).populate('court', 'name venue sport').populate('players.user', 'name skill stamina position experience');
  res.json(full);
});
// Snake-draft split of everyone in the game, with a fairness figure.
router.get('/:id/split', auth, async (req, res) => {
  const game = await Game.findById(req.params.id).populate('players.user', 'name skill stamina position experience');
  if (!game) return res.status(404).json({ message: 'Game not found' });
  const players = game.players.map((p) => p.user).filter(Boolean);
  if (players.length < 2) return res.status(400).json({ message: 'Need at least 2 players to split squads' });
  const { squads, fairness, gap } = autoSplit(players);
  const scored = squads.map((squad, i) => ({ name: i === 0 ? 'Reds' : 'Blues', colour: i === 0 ? 'red' : 'blue', players: squad, meanSkill: Math.round(squad.reduce((s, p) => s + (p.skill || 0), 0) / squad.length) }));
  res.json({ squads: scored, fairness, skillGap: gap, verdict: fairness >= 85 ? 'A fair split — either side could win it' : fairness >= 65 ? 'Close enough for a good game' : 'Lopsided — the draft needs a swap' });
});
module.exports = router;

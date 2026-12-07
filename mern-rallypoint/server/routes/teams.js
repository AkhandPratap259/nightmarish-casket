const express = require('express');
const Team = require('../models/Team');
const Game = require('../models/Game');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { computeBalance, autoSplit, POSITIONS } = require('../lib/balance');
const router = express.Router();
router.get('/:id', auth, async (req, res) => {
  const team = await Team.findById(req.params.id).populate('game', 'title sport date startHour').populate('lineup.player', 'name skill stamina position experience gamesPlayed');
  if (!team) return res.status(404).json({ message: 'Team not found' });
  res.json({ ...team.toObject(), balance: computeBalance(team.lineup, team.game.sport), positions: POSITIONS[team.game.sport] || [] });
});
router.post('/', auth, async (req, res) => {
  const { game: gameId, name, colour } = req.body || {};
  if (!gameId || !name) return res.status(400).json({ message: 'Game and team name are required' });
  if (!['red', 'blue'].includes(colour)) return res.status(400).json({ message: 'Colour must be red or blue' });
  const game = await Game.findById(gameId);
  if (!game) return res.status(404).json({ message: 'Game not found' });
  const existing = await Team.findOne({ game: gameId, colour });
  if (existing) return res.status(409).json({ message: `The ${colour} side already exists for this game` });
  const team = await Team.create({ game: gameId, name: name.trim(), colour, createdBy: req.user.id, lineup: [] });
  res.status(201).json({ ...team.toObject(), balance: computeBalance([], game.sport), positions: POSITIONS[game.sport] || [] });
});
// Set the whole lineup at once: [{ player, position }]. Positions must be
// unique inside the team and valid for the game's sport.
router.patch('/:id/lineup', auth, async (req, res) => {
  const { lineup } = req.body || {};
  if (!Array.isArray(lineup)) return res.status(400).json({ message: 'Lineup must be an array of { player, position }' });
  const team = await Team.findById(req.params.id).populate('game', 'sport');
  if (!team) return res.status(404).json({ message: 'Team not found' });
  const valid = POSITIONS[team.game.sport] || [];
  const counts = {}, seenPlayers = new Set();
  for (const slot of lineup) {
    if (!valid.includes(slot.position)) return res.status(400).json({ message: `${slot.position} is not a position in ${team.game.sport}` });
    counts[slot.position] = (counts[slot.position] || 0) + 1;
    const allowed = valid.filter((v) => v === slot.position).length;
    if (counts[slot.position] > allowed) return res.status(409).json({ message: `This sport takes at most ${allowed} ${slot.position} slot${allowed > 1 ? 's' : ''} a side` });
    if (seenPlayers.has(String(slot.player))) return res.status(409).json({ message: 'The same player cannot fill two positions' });
    seenPlayers.add(String(slot.player));
  }
  if (lineup.length > valid.length) return res.status(400).json({ message: `This sport takes at most ${valid.length} players a side` });
  const players = await User.find({ _id: { $in: lineup.map((l) => l.player) } }).select('name skill stamina position experience');
  if (players.length !== lineup.length) return res.status(404).json({ message: 'One of the players does not exist' });
  // Nobody plays for both sides of the same game.
  const others = await Team.find({ game: team.game._id, _id: { $ne: team._id } });
  const taken = new Set(others.flatMap((t) => t.lineup.map((l) => String(l.player))));
  for (const slot of lineup) {
    if (taken.has(String(slot.player))) return res.status(409).json({ message: 'That player is already on the other side' });
  }
  team.lineup = lineup.map((l) => ({ player: l.player, position: l.position }));
  await team.save();
  const full = await Team.findById(team._id).populate('game', 'title sport date startHour').populate('lineup.player', 'name skill stamina position experience gamesPlayed');
  req.app.get('io').to('rallypoint').emit('team:updated', { id: team._id, name: team.name });
  res.json({ ...full.toObject(), balance: computeBalance(full.lineup, full.game.sport), positions: valid });
});
// Auto-fill this side from the game's players with a snake draft.
router.post('/:id/autobalance', auth, async (req, res) => {
  const team = await Team.findById(req.params.id).populate('game', 'sport');
  if (!team) return res.status(404).json({ message: 'Team not found' });
  const game = await Game.findById(team.game._id).populate('players.user', 'name skill stamina position experience');
  const others = await Team.find({ game: team.game._id, _id: { $ne: team._id } });
  const taken = new Set(others.flatMap((t) => t.lineup.map((l) => String(l.player))));
  const pool = game.players.map((p) => p.user).filter((u) => u && !taken.has(String(u._id)));
  if (!pool.length) return res.status(400).json({ message: 'No free players left in this game' });
  const { squads } = autoSplit(pool);
  const mine = squads[0];
  const valid = POSITIONS[team.game.sport] || [];
  team.lineup = mine.slice(0, valid.length).map((p, i) => ({ player: p._id, position: valid[i] }));
  await team.save();
  const full = await Team.findById(team._id).populate('game', 'title sport date startHour').populate('lineup.player', 'name skill stamina position experience gamesPlayed');
  res.json({ ...full.toObject(), balance: computeBalance(full.lineup, full.game.sport), positions: valid });
});
module.exports = router;

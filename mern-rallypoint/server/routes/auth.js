const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'rallypoint-dev-secret-change-me';
function tokenFor(u) { return jwt.sign({ id: u._id, name: u.name, email: u.email, role: u.role }, SECRET, { expiresIn: '7d' }); }
router.post('/register', async (req, res) => {
  const { name, email, password, role, skill, stamina, position, experience } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: 'That email is already registered' });
  const allowed = ['player', 'organiser'].includes(role) ? role : 'player';
  const user = await User.create({
    name: name.trim(), email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 10), role: allowed,
    skill: Math.max(0, Math.min(100, Number(skill) || 50)), stamina: Math.max(0, Math.min(100, Number(stamina) || 50)),
    position: position || '', experience: ['rookie', 'regular', 'veteran'].includes(experience) ? experience : 'regular'
  });
  res.status(201).json({ token: tokenFor(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user) return res.status(401).json({ message: 'Email or password is wrong' });
  const ok = await bcrypt.compare(password || '', user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Email or password is wrong' });
  res.json({ token: tokenFor(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role, skill: user.skill, stamina: user.stamina, position: user.position, experience: user.experience, gamesPlayed: user.gamesPlayed });
});
module.exports = router;

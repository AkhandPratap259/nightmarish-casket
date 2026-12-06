const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'toolshed-dev-secret-change-me';
function tokenFor(u) { return jwt.sign({ id: u._id, name: u.name, email: u.email, role: u.role }, SECRET, { expiresIn: '7d' }); }
router.post('/register', async (req, res) => {
  const { name, email, password, role, skills } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: 'That email is already registered' });
  const allowed = ['member', 'lender', 'repairer'].includes(role) ? role : 'member';
  const user = await User.create({ name: name.trim(), email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 10), role: allowed, skills: Array.isArray(skills) ? skills : [] });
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
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role, skills: user.skills, neighbourhood: user.neighbourhood });
});
module.exports = router;

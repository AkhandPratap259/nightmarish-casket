const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models/models');
const { auth } = require('../middleware/auth');

const router = express.Router();
const sign = (u) => jwt.sign(
  { id: u._id, name: u.name, email: u.email, role: u.role, shelter: u.shelter || null },
  process.env.JWT_SECRET || 'pawhaven-dev-secret',
  { expiresIn: '7d' }
);

router.post('/register', async (req, res) => {
  const { name, email, password, role, city, phone } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  const allowedRole = ['adopter', 'shelter'].includes(role) ? role : 'adopter';
  try {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role: allowedRole, city: city || '', phone: phone || '' });
    return res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, shelter: user.shelter } });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ message: 'Invalid email or password' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Invalid email or password' });
  return res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, shelter: user.shelter } });
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash').populate('shelter');
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json(user);
});

module.exports = router;

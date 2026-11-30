const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models/models');
const { auth } = require('../middleware/auth');

const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'shiori-dev-secret-change-me';

function sign(user) {
  return jwt.sign(
    { id: user._id, name: user.name, email: user.email, role: user.role },
    SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password needs at least 8 characters' });
  }
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash: await bcrypt.hash(password, 10),
    role: 'member'
  });
  res.status(201).json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  res.json({ token: sign(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } });
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role, joinedAt: user.joinedAt });
});

module.exports = router;

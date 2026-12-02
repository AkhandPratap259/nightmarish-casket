const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LedgerEntry = require('../models/LedgerEntry');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'hourhive-dev-secret';
const WELCOME_CREDITS = 3;

function tokenFor(user) {
  return jwt.sign(
    { id: user._id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  const { name, email, password, bio, neighbourhood, skills } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: 'An account with that email already exists' });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    passwordHash,
    role: 'member',
    bio: (bio || '').trim(),
    neighbourhood: (neighbourhood || '').trim(),
    skills: Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 12) : [],
    credits: WELCOME_CREDITS,
    creditsReserved: 0
  });
  await LedgerEntry.create({
    user: user._id, type: 'welcome', hours: WELCOME_CREDITS,
    balanceAfter: WELCOME_CREDITS, note: 'Welcome credits — every new member starts with 3 hours'
  });
  res.status(201).json({ token: tokenFor(user), user: user.toPublic() });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ message: 'No account with that email' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Wrong password' });
  res.json({ token: tokenFor(user), user: user.toPublic() });
});

router.get('/me', require('../middleware/auth').auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json({ user: user.toPublic() });
});

module.exports = router;

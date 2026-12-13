const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'waymark-dev-secret-change-me';
function sign(user) {
  return jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, SECRET, { expiresIn: '7d' });
}
router.post('/register', async (req, res) => {
  const { name, email, password, role, city, skillLevel, favouriteTerrains, comfortKm } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (String(password).length < 8) return res.status(400).json({ message: 'Password needs at least 8 characters' });
  const cleanRole = ['member', 'host'].includes(role) ? role : 'member';
  const cleanLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(skillLevel) ? skillLevel : 'Beginner';
  const comfort = Number(comfortKm);
  if (await User.findOne({ email: String(email).toLowerCase() })) return res.status(409).json({ message: 'That email already has an account' });
  const passwordHash = await bcrypt.hash(password, 10);
  const list = (v) => (Array.isArray(v) ? v.map(String).map((s) => s.trim()).filter(Boolean).slice(0, 8) : []);
  const user = await User.create({
    name: String(name).trim(), email: String(email).toLowerCase(), passwordHash, role: cleanRole,
    city: city || '', skillLevel: cleanLevel,
    favouriteTerrains: list(favouriteTerrains),
    comfortKm: Number.isFinite(comfort) ? Math.min(60, Math.max(1, comfort)) : 12
  });
  res.status(201).json({ token: sign(user), user: user.toPublic() });
});
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user) return res.status(401).json({ message: 'Wrong email or password' });
  const ok = await bcrypt.compare(String(password || ''), user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Wrong email or password' });
  res.json({ token: sign(user), user: user.toPublic() });
});
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Sign in to continue' });
  res.json({ user: user.toPublic() });
});
module.exports = router;

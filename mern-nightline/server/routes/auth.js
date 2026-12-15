const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { BERTH_TYPES, WINDOWS } = require('../lib/score');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'nightline-dev-secret-change-me';
function sign(user) {
  return jwt.sign({ id: user._id, role: user.role, name: user.name, email: user.email }, SECRET, { expiresIn: '7d' });
}
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, city, preferredBerth, preferredWindow, comfortMinutes } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (String(password).length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: String(email).toLowerCase() })) return res.status(409).json({ message: 'That email is already registered' });
    const user = await User.create({
      name, email, passwordHash: await bcrypt.hash(String(password), 10),
      role: role === 'conductor' ? 'conductor' : 'member',
      city: city || '',
      preferredBerth: BERTH_TYPES.includes(preferredBerth) ? preferredBerth : 'Lower',
      preferredWindow: WINDOWS[preferredWindow] ? preferredWindow : 'evening',
      comfortMinutes: Number(comfortMinutes) > 0 ? Math.min(2400, Math.max(60, Number(comfortMinutes))) : 720
    });
    res.status(201).json({ token: sign(user), user: user.toPublic() });
  } catch (e) { next(e); }
});
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
      return res.status(401).json({ message: 'Email or password is incorrect' });
    }
    res.json({ token: sign(user), user: user.toPublic() });
  } catch (e) { next(e); }
});
router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ message: 'Sign in to continue' });
    res.json({ user: user.toPublic() });
  } catch (e) { next(e); }
});
module.exports = router;

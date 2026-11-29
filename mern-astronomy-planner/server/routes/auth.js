const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const router = express.Router();
const sign = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET || 'astrolog-dev-secret-change-me', { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, latitude, experienceLevel } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email: email.toLowerCase(), password, latitude, experienceLevel });
    res.status(201).json({ token: sign(user), user: user.toPublic() });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await user.comparePassword(password || ''))) return res.status(401).json({ message: 'Invalid email or password' });
    res.json({ token: sign(user), user: user.toPublic() });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(user.toPublic());
});
module.exports = router;

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'kindred-dev-secret';

function sign(user) {
  return jwt.sign(
    { id: user._id, name: user.name, email: user.email, role: user.role },
    SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  const { name, email, password, role, bio, neighbourhood, skills, causes } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  const cleanRole = ['volunteer', 'organiser'].includes(role) ? role : 'volunteer';
  if (await User.findOne({ email: email.toLowerCase().trim() })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash: await bcrypt.hash(password, 10),
    role: cleanRole,
    bio: bio || '',
    neighbourhood: neighbourhood || '',
    skills: Array.isArray(skills) ? skills : [],
    causes: Array.isArray(causes) ? causes : []
  });
  res.status(201).json({ token: sign(user), user: user.toPublic() });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  res.json({ token: sign(user), user: user.toPublic() });
});

router.get('/me', auth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json(user.toPublic());
});

router.patch('/me', auth, async (req, res) => {
  const { bio, neighbourhood, skills, causes } = req.body || {};
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found' });
  if (bio !== undefined) user.bio = bio;
  if (neighbourhood !== undefined) user.neighbourhood = neighbourhood;
  if (Array.isArray(skills)) user.skills = skills;
  if (Array.isArray(causes)) user.causes = causes;
  await user.save();
  res.json(user.toPublic());
});

module.exports = router;

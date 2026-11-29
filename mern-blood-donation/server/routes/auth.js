const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { checkEligibility, ageOn, MIN_AGE, MIN_WEIGHT_KG } = require('../utils/compatibility');
const { auth, loadUser } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = () => process.env.JWT_SECRET || 'dev-only-secret-change-me';

function sign(user) {
  return jwt.sign({ id: user._id, role: user.role, name: user.name }, JWT_SECRET(), { expiresIn: '7d' });
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, bloodGroup, city, phone, dateOfBirth, weightKg, haemoglobin } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(400).json({ message: 'Email already registered' });
    if (role === 'donor' || !role) {
      if (dateOfBirth && ageOn(dateOfBirth) < MIN_AGE) {
        return res.status(400).json({ message: `Donors must be at least ${MIN_AGE} years old` });
      }
      if (weightKg != null && Number(weightKg) < MIN_WEIGHT_KG) {
        return res.status(400).json({ message: `Donors must weigh at least ${MIN_WEIGHT_KG} kg` });
      }
    }
    const user = await User.create({
      name, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 10),
      role: role || 'donor', bloodGroup, city, phone, dateOfBirth, weightKg, haemoglobin
    });
    res.status(201).json({ token: sign(user), user: user.toPublic() });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ token: sign(user), user: user.toPublic() });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/me', auth, loadUser, (req, res) => {
  const user = req.dbUser.toPublic();
  res.json({ ...user, eligibility: checkEligibility(req.dbUser) });
});

module.exports = router;

const jwt = require('jsonwebtoken');
const User = require('../models/User');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'astrolog-dev-secret-change-me');
    req.userId = decoded.id; req.userRole = decoded.role; next();
  } catch { return res.status(401).json({ message: 'Invalid or expired token' }); }
}
function adminOnly(req, res, next) {
  if (req.userRole !== 'admin') return res.status(403).json({ message: 'Admin only' });
  next();
}
async function loadUser(req, res, next) {
  req.user = await User.findById(req.userId); next();
}
module.exports = { auth, adminOnly, loadUser };

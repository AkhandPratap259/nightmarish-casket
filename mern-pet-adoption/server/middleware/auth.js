const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not signed in' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'pawhaven-dev-secret');
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Not signed in' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'This action needs a different role' });
    }
    return next();
  };
}

module.exports = { auth, requireRole };

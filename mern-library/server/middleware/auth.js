const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Sign in required' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'shiori-dev-secret-change-me');
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: 'This action needs a librarian account' });
    }
    next();
  };
}

module.exports = { auth, requireRole };

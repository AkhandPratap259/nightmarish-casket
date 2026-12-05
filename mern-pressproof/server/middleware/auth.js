const jwt = require('jsonwebtoken');

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Sign in required' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'pressproof-dev-secret');
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired — sign in again' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Your role cannot do that' });
    }
    next();
  };
}

module.exports = { auth, requireRole };

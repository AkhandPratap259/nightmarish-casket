const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'rallypoint-dev-secret-change-me';
function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Sign in to continue' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { return res.status(401).json({ message: 'Sign in to continue' }); }
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: 'That needs a different role' });
    next();
  };
}
module.exports = { auth, requireRole };

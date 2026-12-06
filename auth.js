const jwt = require('jsonwebtoken');

// Reads the token from the Authorization: Bearer header or the "token" cookie
function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  const cookie = req.headers.cookie || '';
  const match = cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith('token='));
  return match ? decodeURIComponent(match.slice(6)) : null;
}

function verifyToken(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(403).json({ message: 'No token provided' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, username, role }
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// RBAC: allow only the listed roles
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'Insufficient permissions' });

module.exports = { verifyToken, requireRole, extractToken };

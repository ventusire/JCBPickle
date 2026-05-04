const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'pickleball-secret-2024-change-in-production';

const authMiddleware = (req, res, next) => {
  const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const adminMiddleware = (req, res, next) => {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    next();
  });
};

module.exports = { authMiddleware, adminMiddleware, JWT_SECRET };

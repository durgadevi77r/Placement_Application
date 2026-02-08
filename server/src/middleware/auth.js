import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { verifyAccess } from '../utils/jwt.js';

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function authRequired(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const decoded = verifyAccess(token);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) return res.status(403).json({ error: 'Forbidden' });
    next();
  };
}

export async function requireApproved(req, res, next) {
  const me = await User.findById(req.user.id);
  if (!me) return res.status(401).json({ error: 'Unauthorized' });
  if (me.role !== 'student') return res.status(403).json({ error: 'Forbidden' });
  if (me.status !== 'Approved') {
    if (me.status === 'Pending') return res.status(403).json({ error: 'Your registration is under placement cell verification.' });
    if (me.status === 'Rejected') return res.status(403).json({ error: 'Your registration was rejected. Please contact the placement cell.' });
  }
  next();
}

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config.js';

export const COOKIE = 'rrc_session';

export function cookieOptions() {
  return { httpOnly: true, secure: config.isProd, sameSite: 'strict', maxAge: 8 * 3600 * 1000, path: '/' };
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user || !user.active) return res.status(401).json({ error: 'Session invalid' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session invalid or expired' });
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'You do not have permission to do this' });

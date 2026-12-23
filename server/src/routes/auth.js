import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { config } from '../config.js';
import { COOKIE, cookieOptions, requireAuth } from '../middleware/auth.js';
import { asyncH, validate } from '../middleware/error.js';
import { loginSchema } from '../utils/validation.js';
import { audit } from '../utils/audit.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts, try again later' } });
// Pre-computed hash so unknown-email logins cost the same time as real ones
const DUMMY = bcrypt.hashSync('dummy-password-for-timing', 12);

r.post('/login', limiter, validate(loginSchema), asyncH(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash +failedLogins +lockUntil');
  const generic = () => res.status(401).json({ error: 'Invalid email or password' });
  if (!user || !user.active) { await bcrypt.compare(password, DUMMY); return generic(); }
  if (user.lockUntil && user.lockUntil > new Date()) return res.status(423).json({ error: 'Account temporarily locked. Try again later.' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    user.failedLogins += 1;
    if (user.failedLogins >= 5) { user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); user.failedLogins = 0; }
    await user.save();
    return generic();
  }
  user.failedLogins = 0; user.lockUntil = undefined; await user.save();
  const token = jwt.sign({ sub: String(user._id), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.cookie(COOKIE, token, cookieOptions());
  req.user = user; audit(req, 'login', String(user._id));
  res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
}));

r.post('/logout', (req, res) => { res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined }); res.json({ ok: true }); });

r.get('/me', requireAuth, (req, res) => res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role } }));

export default r;

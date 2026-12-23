import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncH, validate } from '../middleware/error.js';
import { userSchema } from '../utils/validation.js';
import { audit } from '../utils/audit.js';

const r = Router();
r.use(requireAuth, requireRole('admin'));

r.get('/', asyncH(async (req, res) => res.json({ users: await User.find().sort('name') })));

r.post('/', validate(userSchema), asyncH(async (req, res) => {
  const { password, ...rest } = req.body;
  const u = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 12) });
  audit(req, 'user.create', String(u._id));
  res.status(201).json({ user: u });
}));

r.patch('/:id/active', asyncH(async (req, res) => {
  if (String(req.user._id) === req.params.id) return res.status(400).json({ error: 'You cannot deactivate your own account' });
  const u = await User.findByIdAndUpdate(req.params.id, { active: req.body.active === true }, { new: true });
  if (!u) return res.status(404).json({ error: 'User not found' });
  audit(req, 'user.active', req.params.id);
  res.json({ user: u });
}));

export default r;

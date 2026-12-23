import AuditLog from '../models/AuditLog.js';
export const audit = (req, action, target) =>
  AuditLog.create({ user: req.user?._id, action, target, ip: req.ip }).catch((e) => console.error('audit failed', e.message));

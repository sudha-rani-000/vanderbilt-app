import { Router } from 'express';
import crypto from 'node:crypto';
import Assessment from '../models/Assessment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncH, validate } from '../middleware/error.js';
import { assessmentSchema, reviewSchema } from '../utils/validation.js';
import { scoreAssessment } from '../utils/scoring.js';
import { encrypt } from '../utils/crypto.js';
import { buildReport } from '../utils/pdf.js';
import { audit } from '../utils/audit.js';

const r = Router();
r.use(requireAuth);

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const newRecordId = (date) => `RRC-${date.replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

// Staff may only see records they entered; doctors and admins see all.
const scope = (user) => (user.role === 'staff' ? { enteredBy: user._id } : {});

r.post('/', requireRole('admin', 'doctor', 'staff'), validate(assessmentSchema), asyncH(async (req, res) => {
  const d = req.body;
  const scores = scoreAssessment(d.responses);
  const doc = await Assessment.create({
    recordId: newRecordId(d.assessmentDate),
    student: { ...d.student, nameLower: d.student.name.toLowerCase() },
    teacherEnc: {
      name: encrypt(d.teacher.name), classNamePeriod: encrypt(d.teacher.classNamePeriod),
      classTime: encrypt(d.teacher.classTime), contact: encrypt(d.teacher.contact),
    },
    commentsEnc: encrypt(d.comments),
    assessmentDate: d.assessmentDate,
    observationPeriod: d.observationPeriod,
    medicationStatus: d.medicationStatus,
    language: d.language,
    responses: d.responses,
    scores,
    enteredBy: req.user._id,
  });
  audit(req, 'assessment.create', doc.recordId);
  res.status(201).json({ assessment: doc.toClient() });
}));

r.get('/', asyncH(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const filter = { ...scope(req.user) };
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q) {
    const rx = new RegExp(esc(q.toLowerCase()), 'i');
    filter.$or = [{ 'student.nameLower': rx }, { recordId: new RegExp(esc(q), 'i') }];
  }
  const from = String(req.query.from || ''), to = String(req.query.to || '');
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  if (isDate(from) || isDate(to)) {
    filter.assessmentDate = {};
    if (isDate(from)) filter.assessmentDate.$gte = from;
    if (isDate(to)) filter.assessmentDate.$lte = to;
  }
  const [items, total] = await Promise.all([
    Assessment.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Assessment.countDocuments(filter),
  ]);
  audit(req, 'assessment.search', q || '(all)');
  res.json({ items: items.map((i) => i.toClient()), total, page, pages: Math.ceil(total / limit) });
}));

async function load(req, res) {
  const a = await Assessment.findOne({ _id: req.params.id, ...scope(req.user) });
  if (!a) { res.status(404).json({ error: 'Assessment not found' }); return null; }
  return a;
}

r.get('/:id', asyncH(async (req, res) => {
  const a = await load(req, res); if (!a) return;
  audit(req, 'assessment.view', a.recordId);
  res.json({ assessment: a.toClient() });
}));

r.get('/:id/pdf', asyncH(async (req, res) => {
  const a = await load(req, res); if (!a) return;
  audit(req, 'assessment.pdf', a.recordId);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${a.recordId}.pdf"`);
  res.setHeader('Cache-Control', 'no-store');
  buildReport(a.toClient(), { generatedBy: req.user.name }).pipe(res);
}));

r.patch('/:id/review', requireRole('admin', 'doctor'), validate(reviewSchema), asyncH(async (req, res) => {
  const a = await load(req, res); if (!a) return;
  a.doctorNotesEnc = encrypt(req.body.doctorNotes);
  a.reviewedBy = req.user._id; a.reviewedAt = new Date();
  await a.save();
  audit(req, 'assessment.review', a.recordId);
  res.json({ assessment: a.toClient() });
}));

r.delete('/:id', requireRole('admin'), asyncH(async (req, res) => {
  const a = await Assessment.findByIdAndDelete(req.params.id);
  if (!a) return res.status(404).json({ error: 'Assessment not found' });
  audit(req, 'assessment.delete', a.recordId);
  res.json({ ok: true });
}));

export default r;

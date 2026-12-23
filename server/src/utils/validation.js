import { z } from 'zod';

const clean = (s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
const text = (max, min = 0) => z.string().transform(clean).pipe(z.string().min(min).max(max));

const responsesSchema = z.record(z.string(), z.number().int()).superRefine((r, ctx) => {
  for (let n = 1; n <= 43; n++) {
    const v = r[String(n)];
    if (v === undefined) { ctx.addIssue({ code: 'custom', message: `Item ${n} is required`, path: [String(n)] }); continue; }
    const [lo, hi] = n <= 35 ? [0, 3] : [1, 5];
    if (v < lo || v > hi) ctx.addIssue({ code: 'custom', message: `Item ${n} must be ${lo}-${hi}`, path: [String(n)] });
  }
  for (const k of Object.keys(r)) {
    const n = Number(k);
    if (!Number.isInteger(n) || n < 1 || n > 43) ctx.addIssue({ code: 'custom', message: `Unknown item ${k}`, path: [k] });
  }
});

export const assessmentSchema = z.object({
  student: z.object({
    name: text(100, 1),
    gradeLevel: text(30, 1),
    dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
    gender: z.enum(['male', 'female', 'other', '']).optional(),
    schoolName: text(150).optional(),
  }),
  teacher: z.object({
    name: text(100, 1),
    classNamePeriod: text(100).optional(),
    classTime: text(50).optional(),
    contact: text(100).optional(),
  }),
  assessmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  observationPeriod: z.object({
    value: z.number().int().min(1).max(999),
    unit: z.enum(['weeks', 'months']),
  }),
  medicationStatus: z.enum(['on_medication', 'not_on_medication', 'not_sure']),
  responses: responsesSchema,
  comments: text(2000).optional(),
  language: z.enum(['en', 'te']).default('en'),
}).superRefine((d, ctx) => {
  const today = new Date().toISOString().slice(0, 10);
  if (d.assessmentDate > today) ctx.addIssue({ code: 'custom', path: ['assessmentDate'], message: 'Assessment date cannot be in the future' });
  if (d.student.dateOfBirth && d.student.dateOfBirth > today) ctx.addIssue({ code: 'custom', path: ['student', 'dateOfBirth'], message: 'Date of birth cannot be in the future' });
});

export const loginSchema = z.object({ email: z.string().email().max(150).toLowerCase(), password: z.string().min(1).max(200) });

export const passwordRule = z.string().min(10).max(128)
  .regex(/[a-z]/, 'needs a lowercase letter').regex(/[A-Z]/, 'needs an uppercase letter')
  .regex(/\d/, 'needs a digit').regex(/[^A-Za-z0-9]/, 'needs a symbol');

export const userSchema = z.object({
  name: text(100, 1),
  email: z.string().email().max(150).toLowerCase(),
  password: passwordRule,
  role: z.enum(['admin', 'doctor', 'staff']),
});

export const reviewSchema = z.object({ doctorNotes: text(3000) });

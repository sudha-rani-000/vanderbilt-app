import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { scoreAssessment } = await import('../src/utils/scoring.js');
const { assessmentSchema } = await import('../src/utils/validation.js');
const { encrypt, decrypt } = await import('../src/utils/crypto.js');
const { buildReport } = await import('../src/utils/pdf.js');
const Q = JSON.parse(fs.readFileSync(new URL('../../shared/questions.json', import.meta.url)));

const resp = (fn) => Object.fromEntries(Array.from({ length: 43 }, (_, i) => [String(i + 1), fn(i + 1)]));
const base = (responses) => ({
  student: { name: 'Test Student', gradeLevel: '4' }, teacher: { name: 'T' },
  assessmentDate: '2026-01-05', observationPeriod: { value: 3, unit: 'months' },
  medicationStatus: 'not_sure', responses,
});

test('question bank has 43 items, numbered 1..43, with en+te text', () => {
  assert.equal(Q.items.length, 43);
  Q.items.forEach((it, i) => { assert.equal(it.n, i + 1); assert.ok(it.en && it.te); });
});

test('scoring: all zeros / all max', () => {
  const z = scoreAssessment(resp((n) => (n <= 35 ? 0 : 1)));
  assert.deepEqual(z, { count2or3_q1_9: 0, count2or3_q10_18: 0, totalSymptomScore_q1_18: 0, count2or3_q19_28: 0, count2or3_q29_35: 0, count4or5_q36_43: 0, averagePerformanceScore: 1 });
  const m = scoreAssessment(resp((n) => (n <= 35 ? 3 : 5)));
  assert.deepEqual(m, { count2or3_q1_9: 9, count2or3_q10_18: 9, totalSymptomScore_q1_18: 54, count2or3_q19_28: 10, count2or3_q29_35: 7, count4or5_q36_43: 8, averagePerformanceScore: 5 });
});

test('scoring: boundaries (1 does not count, 2 does; 3 does not count as problem, 4 does)', () => {
  const s = scoreAssessment(resp((n) => (n <= 35 ? (n === 1 ? 2 : 1) : n === 36 ? 4 : 3)));
  assert.equal(s.count2or3_q1_9, 1);
  assert.equal(s.count4or5_q36_43, 1);
  assert.equal(s.totalSymptomScore_q1_18, 19);
  assert.equal(s.averagePerformanceScore, 3.13);
});

test('scoring never emits a diagnosis/interpretation field', () => {
  const keys = Object.keys(scoreAssessment(resp(() => 1))).join(' ').toLowerCase();
  assert.ok(!/diagnos|adhd|criteria|risk|positive/.test(keys));
});

test('validation accepts a complete valid submission', () => {
  assert.ok(assessmentSchema.safeParse(base(resp((n) => (n <= 35 ? 0 : 3)))).success);
});

test('validation rejects out-of-range, missing, unknown items', () => {
  assert.ok(!assessmentSchema.safeParse(base(resp((n) => (n === 5 ? 4 : 0)))).success, '0-3 scale enforced');
  assert.ok(!assessmentSchema.safeParse(base(resp((n) => (n === 40 ? 0 : 3)))).success, '1-5 scale enforced (0 invalid)');
  assert.ok(!assessmentSchema.safeParse(base(resp((n) => (n === 40 ? 6 : 3)))).success);
  const r = resp(() => 1); delete r['12'];
  assert.ok(!assessmentSchema.safeParse(base(r)).success, 'missing item');
  assert.ok(!assessmentSchema.safeParse(base({ ...resp(() => 1), 44: 1 })).success, 'unknown item');
});

test('validation rejects future dates, blank names, bad unit', () => {
  const ok = base(resp((n) => (n <= 35 ? 0 : 3)));
  assert.ok(!assessmentSchema.safeParse({ ...ok, assessmentDate: '2999-01-01' }).success);
  assert.ok(!assessmentSchema.safeParse({ ...ok, student: { name: '  ', gradeLevel: '4' } }).success);
  assert.ok(!assessmentSchema.safeParse({ ...ok, observationPeriod: { value: 3, unit: 'years' } }).success);
});

test('encryption round-trips, is randomised, and detects tampering', () => {
  const c1 = encrypt('Sensitive ప్రయోగం'), c2 = encrypt('Sensitive ప్రయోగం');
  assert.notEqual(c1, c2);
  assert.equal(decrypt(c1), 'Sensitive ప్రయోగం');
  const parts = c1.split(':'); parts[3] = Buffer.from('xxxxxxxx').toString('base64');
  assert.throws(() => decrypt(parts.join(':')));
  assert.equal(encrypt(''), '');
});

test('PDF report renders a valid PDF', async () => {
  const responses = resp((n) => (n <= 35 ? 1 : 3));
  const a = {
    recordId: 'RRC-TEST', student: { name: 'Test Student', gradeLevel: '4', dateOfBirth: '', schoolName: '' },
    teacher: { name: 'T', classNamePeriod: '', classTime: '' }, assessmentDate: '2026-01-05',
    observationPeriod: { value: 3, unit: 'months' }, medicationStatus: 'not_sure', responses,
    scores: scoreAssessment(responses), comments: 'x', doctorNotes: '',
  };
  const chunks = []; const doc = buildReport(a, { generatedBy: 'Tester' });
  for await (const c of doc) chunks.push(c);
  const buf = Buffer.concat(chunks);
  assert.equal(buf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(buf.length > 3000);
  fs.writeFileSync(process.env.PDF_OUT || '/tmp/work/sample-report.pdf', buf);
});

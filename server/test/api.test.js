// Integration tests. Require a throwaway MongoDB: MONGODB_TEST_URI=mongodb://127.0.0.1:27017/rrc_test npm test
import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const uri = process.env.MONGODB_TEST_URI;
if (!uri) {
  test('API integration tests', { skip: 'set MONGODB_TEST_URI to run' }, () => {});
} else {
  const { default: mongoose } = await import('mongoose');
  const { default: request } = await import('supertest');
  const { default: bcrypt } = await import('bcryptjs');
  const { createApp } = await import('../src/app.js');
  const { default: User } = await import('../src/models/User.js');
  const { default: Assessment } = await import('../src/models/Assessment.js');

  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  const hash = await bcrypt.hash('Sample#Pass123', 4);
  await User.create([
    { name: 'A', email: 'admin@t.test', role: 'admin', passwordHash: hash },
    { name: 'D', email: 'doc@t.test', role: 'doctor', passwordHash: hash },
    { name: 'S1', email: 's1@t.test', role: 'staff', passwordHash: hash },
    { name: 'S2', email: 's2@t.test', role: 'staff', passwordHash: hash },
  ]);
  const app = createApp();
  const login = async (email) => { const a = request.agent(app); await a.post('/api/auth/login').send({ email, password: 'Sample#Pass123' }).expect(200); return a; };
  const resp = Object.fromEntries(Array.from({ length: 43 }, (_, i) => [String(i + 1), i < 35 ? 1 : 3]));
  const body = (name) => ({
    student: { name, gradeLevel: '4' }, teacher: { name: 'Secret Teacher', contact: '999' },
    assessmentDate: '2026-01-05', observationPeriod: { value: 3, unit: 'months' }, medicationStatus: 'not_sure',
    responses: resp, comments: 'private comment',
  });

  test('unauthenticated requests are rejected', async () => {
    await request(app).get('/api/assessments').expect(401);
    await request(app).post('/api/assessments').send(body('x')).expect(401);
  });
  test('bad login is generic 401; locks after repeated failures', async () => {
    await request(app).post('/api/auth/login').send({ email: 'nobody@t.test', password: 'x' }).expect(401);
    for (let i = 0; i < 5; i++) await request(app).post('/api/auth/login').send({ email: 's2@t.test', password: 'wrong' }).expect(401);
    await request(app).post('/api/auth/login').send({ email: 's2@t.test', password: 'Sample#Pass123' }).expect(423);
    await User.updateOne({ email: 's2@t.test' }, { $unset: { lockUntil: 1 } });
  });
  test('create validates, scores, encrypts at rest, and never returns a diagnosis', async () => {
    const s1 = await login('s1@t.test');
    await s1.post('/api/assessments').send({ ...body('Bad'), responses: { ...resp, 3: 9 } }).expect(400);
    const r = await s1.post('/api/assessments').send(body('Test Alpha')).expect(201);
    assert.equal(r.body.assessment.scores.totalSymptomScore_q1_18, 18);
    assert.ok(!JSON.stringify(r.body).toLowerCase().includes('diagnos'));
    const raw = await Assessment.collection.findOne({ recordId: r.body.assessment.recordId });
    assert.ok(!JSON.stringify(raw).includes('Secret Teacher') && !JSON.stringify(raw).includes('private comment'));
  });
  test('RBAC: staff see only their own; doctor sees all; staff cannot delete/review; admin can delete', async () => {
    const s1 = await login('s1@t.test'), s2 = await login('s2@t.test'), d = await login('doc@t.test'), a = await login('admin@t.test');
    const mine = (await s1.get('/api/assessments').expect(200)).body;
    assert.equal(mine.total, 1);
    assert.equal((await s2.get('/api/assessments').expect(200)).body.total, 0);
    const id = mine.items[0].id;
    await s2.get(`/api/assessments/${id}`).expect(404);
    await s1.patch(`/api/assessments/${id}/review`).send({ doctorNotes: 'n' }).expect(403);
    await s1.delete(`/api/assessments/${id}`).expect(403);
    await s1.get('/api/users').expect(403);
    assert.equal((await d.get('/api/assessments?q=alpha').expect(200)).body.total, 1);
    await d.patch(`/api/assessments/${id}/review`).send({ doctorNotes: 'seen' }).expect(200);
    const pdf = await d.get(`/api/assessments/${id}/pdf`).expect(200);
    assert.match(pdf.headers['content-type'], /pdf/);
    await a.delete(`/api/assessments/${id}`).expect(200);
  });
  test('search input is regex-escaped (no ReDoS / injection)', async () => {
    const d = await login('doc@t.test');
    await d.get('/api/assessments').query({ q: '.*(' }).expect(200);
    await d.get('/api/assessments').query({ q: { $ne: 1 } }).expect(200);
  });
  test.after(async () => { await mongoose.disconnect(); });
}

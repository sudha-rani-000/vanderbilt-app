// SAMPLE / FICTIONAL DATA ONLY. Refuses to run in production.
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { config } from '../src/config.js';
import User from '../src/models/User.js';
import Assessment from '../src/models/Assessment.js';
import { scoreAssessment } from '../src/utils/scoring.js';
import { encrypt } from '../src/utils/crypto.js';

if (config.isProd) { console.error('Refusing to seed in production.'); process.exit(1); }
await mongoose.connect(config.mongoUri);

const pw = 'Sample#Pass123';
const mk = async (name, email, role) =>
  (await User.findOne({ email })) || User.create({ name, email, role, passwordHash: await bcrypt.hash(pw, 12) });
const admin = await mk('Sample Admin', 'admin@example.test', 'admin');
const doctor = await mk('Dr. Sample Doctor', 'doctor@example.test', 'doctor');
await mk('Sample Front Desk', 'staff@example.test', 'staff');

const mkResponses = (fn) => Object.fromEntries(Array.from({ length: 43 }, (_, i) => [String(i + 1), fn(i + 1)]));
const samples = [
  ['Test Student One', '5', (n) => (n <= 35 ? n % 4 : 3)],
  ['Test Student Two', '7', (n) => (n <= 35 ? 0 : 3)],
  ['Test Student Three', '3', (n) => (n <= 35 ? (n <= 9 ? 2 : 1) : 4)],
];
await Assessment.deleteMany({ 'student.name': /^Test Student / });
for (const [name, grade, fn] of samples) {
  const responses = mkResponses(fn);
  await Assessment.create({
    recordId: `RRC-SAMPLE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    student: { name, nameLower: name.toLowerCase(), gradeLevel: grade, gender: '', schoolName: 'Sample School' },
    teacherEnc: { name: encrypt('Sample Teacher'), classNamePeriod: encrypt('Period 1'), classTime: encrypt('9:00'), contact: encrypt('') },
    commentsEnc: encrypt('Sample data - not a real patient.'),
    assessmentDate: new Date().toISOString().slice(0, 10),
    observationPeriod: { value: 3, unit: 'months' },
    medicationStatus: 'not_sure', language: 'en', responses, scores: scoreAssessment(responses), enteredBy: doctor._id,
  });
}
console.log(`Seeded users (password: ${pw}) and 3 fictional assessments. admin id ${admin._id}`);
await mongoose.disconnect();

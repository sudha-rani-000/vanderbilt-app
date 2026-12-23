// Usage: node scripts/createAdmin.js "Dr Name" email@example.com 'StrongPassw0rd!'
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../src/config.js';
import User from '../src/models/User.js';
import { userSchema } from '../src/utils/validation.js';

const [name, email, password, role = 'admin'] = process.argv.slice(2);
const p = userSchema.safeParse({ name, email, password, role });
if (!p.success) { console.error(p.error.issues.map((i) => `${i.path}: ${i.message}`).join('\n')); process.exit(1); }
await mongoose.connect(config.mongoUri);
await User.create({ name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await bcrypt.hash(p.data.password, 12) });
console.log(`Created ${p.data.role}: ${p.data.email}`);
await mongoose.disconnect();

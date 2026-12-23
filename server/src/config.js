import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rrc_vanderbilt',
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  fieldKey: required('FIELD_ENCRYPTION_KEY'),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  trustProxy: process.env.TRUST_PROXY === 'true',
};

if (config.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
if (!/^[0-9a-fA-F]{64}$/.test(config.fieldKey)) throw new Error('FIELD_ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
if (isProd && /^0+$/.test(config.fieldKey)) throw new Error('FIELD_ENCRYPTION_KEY must not be the placeholder value in production');
if (isProd && config.jwtSecret.startsWith('change-me')) throw new Error('JWT_SECRET must not be the placeholder value in production');

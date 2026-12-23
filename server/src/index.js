
import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';

// Fix MongoDB Atlas DNS resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

mongoose.set('sanitizeFilter', true);

try {
  const mongoOptions = {
  family: 4,
  minPoolSize: 0,
  serverSelectionTimeoutMS: 15000
};

  if (config.mongoUri.includes('mongodb+srv://') || process.env.MONGODB_TLS === 'true') {
    mongoOptions.tls = true;
    mongoOptions.tlsAllowInvalidCertificates = false;
  }

  await mongoose.connect(config.mongoUri, mongoOptions);

  console.log('MongoDB connected');

  createApp().listen(config.port, () => {
    console.log(`Server listening on :${config.port}`);
  });

} catch (error) {
  console.error('MongoDB connection failed:', error);
  process.exit(1);
}

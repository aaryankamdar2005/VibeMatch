const path = require('path');
const dotenv = require('dotenv');

// Load server/.env regardless of whether the process is started from repo root or server/
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';

const env = {
  NODE_ENV,
  isProd: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || (NODE_ENV === 'test' ? 'test-jwt-secret-key-at-least-32-chars' : ''),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  NOMINATIM_USER_AGENT: process.env.NOMINATIM_USER_AGENT || 'VibeMatch/1.0 (contact@example.com)',
  OVERPASS_URL: process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter',
  OSRM_BASE_URL: process.env.OSRM_BASE_URL || 'https://router.project-osrm.org',
  SEED_CITY: process.env.SEED_CITY || 'Bengaluru',
};

/**
 * Validate required runtime environment variables before starting the HTTP server.
 * Kept as a function so unit/integration tests can import app.js without requiring Atlas env vars.
 */
function validateServerEnv() {
  if (!env.MONGO_URI || env.MONGO_URI.includes('<username>')) {
    throw new Error('MONGO_URI is missing or still contains placeholder values in server/.env');
  }
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be set (at least 16 characters) in server/.env');
  }
}

module.exports = { env, validateServerEnv };

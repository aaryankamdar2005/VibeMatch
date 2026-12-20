const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { env } = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const friendRoutes = require('./routes/friendRoutes');
const geocodeRoutes = require('./routes/geocodeRoutes');
const eventRoutes = require('./routes/eventRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust the first proxy hop (needed for accurate client IP rate limiting behind HF Spaces/Render/Vercel)
app.set('trust proxy', 1);

// Security headers (allowing OSM tiles, DiceBear SVG data URIs, and Leaflet inline styles)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org', 'https://tile.openstreetmap.org'],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  })
);

// Parse JSON payloads with a modest size limit to protect against oversized bodies
app.use(express.json({ limit: '100kb' }));

if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}

// Baseline rate limiter across all /api routes; auth and geocode get stricter limits in later phases
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many requests, please try again shortly.' } },
});

app.use('/api', apiLimiter);

// Health check endpoint for uptime monitoring and Phase 1 smoke verification
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/geocode', geocodeRoutes);
app.use('/api/events', eventRoutes);

// Serve built React client in single-container deployments (e.g., Hugging Face Spaces Docker)
const clientDist = path.resolve(__dirname, '../../client/dist');
if (!env.isTest && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404 and central error handling must be registered after all routes
app.use(notFound);
app.use(errorHandler);

module.exports = app;

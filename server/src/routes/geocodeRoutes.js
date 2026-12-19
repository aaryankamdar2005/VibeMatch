const express = require('express');
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { geocodeQuerySchema } = require('../validators/userValidator');
const { geocode } = require('../controllers/geocodeController');

const router = express.Router();

// Stricter rate limit on geocode proxy to protect Nominatim's 1 req/sec fair-use budget
const geocodeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: { error: { message: 'Too many geocoding requests, please slow down.' } },
});

router.get('/', requireAuth, geocodeLimiter, validate(geocodeQuerySchema), asyncHandler(geocode));

module.exports = router;

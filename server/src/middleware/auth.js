const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verify the Bearer JWT from the Authorization header and load the active user onto req.user.
 * Rejects missing, malformed, expired tokens, or tokens belonging to deleted accounts.
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError(401, 'Authentication required');
  }

  // jwt.verify throws JsonWebTokenError or TokenExpiredError, both mapped to 401 by errorHandler
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  if (!payload || !payload.sub || !mongoose.Types.ObjectId.isValid(payload.sub)) {
    throw new AppError(401, 'Invalid token');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'User account no longer exists');
  }

  req.user = user;
  next();
});

module.exports = { requireAuth };

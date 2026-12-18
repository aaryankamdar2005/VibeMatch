const { env } = require('../config/env');

/**
 * Normalize different error types (AppError, Zod, Mongoose, JWT) into one consistent JSON shape:
 * { error: { message, details? } }
 */
function formatError(err) {
  if (err.isOperational) {
    return {
      statusCode: err.statusCode || 500,
      message: err.message,
      details: err.details,
    };
  }

  // Zod validation error
  if (err.name === 'ZodError' && Array.isArray(err.issues)) {
    return {
      statusCode: 400,
      message: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({
      path: e.path,
      message: e.message,
    }));
    return {
      statusCode: 400,
      message: 'Validation failed',
      details,
    };
  }

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid ${err.path || 'identifier'} format`,
    };
  }

  // MongoDB duplicate key error (e.g. unique email)
  if (err.code === 11000) {
    const fields = err.keyValue ? Object.keys(err.keyValue) : ['field'];
    return {
      statusCode: 409,
      message: `Duplicate value for ${fields.join(', ')}`,
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return {
      statusCode: 401,
      message: err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token',
    };
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    return {
      statusCode: 400,
      message: 'Invalid JSON in request body',
    };
  }

  return {
    statusCode: 500,
    message: env.isProd ? 'Internal server error' : err.message || 'Internal server error',
  };
}

// Express requires the 4-argument signature (err, req, res, next) to treat this as an error handler.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const { statusCode, message, details } = formatError(err);

  if (statusCode >= 500 && !env.isTest) {
    console.error('[Server Error]', err);
  }

  const payload = {
    error: {
      message,
    },
  };

  if (details && details.length > 0) {
    payload.error.details = details;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;

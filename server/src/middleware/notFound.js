const AppError = require('../utils/AppError');

/**
 * Catch-all middleware for unmatched routes.
 * Passes a 404 AppError into the central errorHandler so all 404s share the same JSON shape.
 */
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;

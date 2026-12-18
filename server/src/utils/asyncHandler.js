/**
 * Wrap an async Express route/middleware function so any rejected promise
 * is forwarded to Express's central errorHandler via next(err).
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

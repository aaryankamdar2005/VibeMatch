const mongoose = require('mongoose');
const { z } = require('zod');

/**
 * Reusable Zod schema for validating MongoDB ObjectId strings in route params or payloads.
 */
const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid identifier format',
  });

/**
 * Express middleware that validates req.body, req.params, and/or req.query using a Zod schema.
 * Parsed (trimmed/coerced) values replace the raw inputs so downstream handlers receive clean data.
 */
function validate(schemas) {
  return function validateRequest(req, res, next) {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { validate, objectIdSchema };

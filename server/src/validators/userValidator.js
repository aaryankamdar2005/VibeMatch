const { z } = require('zod');
const { ALLOWED_INTERESTS, BUDGET_OPTIONS, ALLOWED_AVATARS } = require('../constants/interests');
const { objectIdSchema } = require('../middleware/validate');

const geoPointSchema = z.object({
  type: z.literal('Point'),
  coordinates: z
    .tuple([
      z.number().min(-180, 'Longitude must be >= -180').max(180, 'Longitude must be <= 180'),
      z.number().min(-90, 'Latitude must be >= -90').max(90, 'Latitude must be <= 90'),
    ]),
});

const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(1, 'Name cannot be empty').max(40, 'Name must be at most 40 characters').optional(),
      avatar: z.enum(['', ...ALLOWED_AVATARS]).optional(),
      home: z
        .object({
          addressText: z.string().trim().min(1, 'Address text is required').max(200),
          location: geoPointSchema,
        })
        .optional(),
      interests: z
        .array(z.enum(ALLOWED_INTERESTS))
        .max(8, 'Select at most 8 interests')
        .transform((items) => [...new Set(items)])
        .optional(),
      budget: z.enum(BUDGET_OPTIONS).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one profile field must be provided',
    }),
};

const addFriendSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Friend email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
  }),
};

const removeFriendSchema = {
  params: z.object({
    userId: objectIdSchema,
  }),
};

const geocodeQuerySchema = {
  query: z.object({
    q: z
      .string({ required_error: 'Query parameter q is required' })
      .trim()
      .min(3, 'Search query must be at least 3 characters')
      .max(120, 'Search query is too long'),
  }),
};

module.exports = {
  geoPointSchema,
  updateProfileSchema,
  addFriendSchema,
  removeFriendSchema,
  geocodeQuerySchema,
};

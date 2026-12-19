const { z } = require('zod');
const { ALLOWED_INTERESTS } = require('../constants/interests');
const { objectIdSchema } = require('../middleware/validate');
const { geoPointSchema } = require('./userValidator');

const scheduledForSchema = z
  .union([z.string().datetime({ message: 'Invalid ISO date/time' }), z.string().min(1), z.null()])
  .optional()
  .transform((val) => {
    if (!val) return null;
    const date = new Date(val);
    if (Number.isNaN(date.getTime())) {
      throw new Error('Invalid date/time');
    }
    return date;
  });

const createEventSchema = {
  body: z.object({
    title: z
      .string({ required_error: 'Event title is required' })
      .trim()
      .min(1, 'Event title is required')
      .max(80, 'Event title must be at most 80 characters'),
    scheduledFor: scheduledForSchema,
  }),
};

const eventIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

const updateEventSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title cannot be empty').max(80).optional(),
      scheduledFor: scheduledForSchema,
    })
    .refine((data) => data.title !== undefined || data.scheduledFor !== undefined, {
      message: 'Provide title or scheduledFor to update',
    }),
};

const addFriendParticipantBody = z.object({
  userId: objectIdSchema,
});

const addGuestParticipantBody = z.object({
  name: z.string().trim().min(1, 'Guest name is required').max(40),
  addressText: z.string().trim().min(1, 'Guest address is required').max(200),
  location: geoPointSchema,
  interests: z
    .array(z.enum(ALLOWED_INTERESTS))
    .max(8)
    .default([])
    .transform((list) => [...new Set(list)]),
});

const addParticipantSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.union([addFriendParticipantBody, addGuestParticipantBody]),
};

const removeParticipantSchema = {
  params: z.object({
    id: objectIdSchema,
    pid: objectIdSchema,
  }),
};

const confirmMeSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      addressText: z.string().trim().min(1).max(200).optional(),
      location: geoPointSchema.optional(),
      interests: z
        .array(z.enum(ALLOWED_INTERESTS))
        .max(8)
        .transform((list) => [...new Set(list)])
        .optional(),
    })
    .refine(
      (data) => !(data.location && !data.addressText) && !(data.addressText && !data.location),
      {
        message: 'Provide both addressText and location when overriding your location',
      }
    ),
};

module.exports = {
  createEventSchema,
  eventIdParamSchema,
  updateEventSchema,
  addParticipantSchema,
  removeParticipantSchema,
  confirmMeSchema,
};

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

const planSchema = z
  .object({
    mode: z.enum(['profiles', 'custom']),
    label: z.string().trim().max(80).default(''),
    interests: z
      .array(z.enum(ALLOWED_INTERESTS))
      .max(8)
      .default([])
      .transform((list) => [...new Set(list)]),
  })
  .refine(
    (p) => p.mode === 'profiles' || p.interests.length > 0,
    { message: 'Pick at least one activity when using a custom plan' }
  );

const updateEventSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(1, 'Title cannot be empty').max(80).optional(),
      scheduledFor: scheduledForSchema,
      plan: planSchema.optional(),
    })
    .refine(
      (data) =>
        data.title !== undefined || data.scheduledFor !== undefined || data.plan !== undefined,
      {
        message: 'Provide title, scheduledFor, or plan to update',
      }
    ),
};

const planChatSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    message: z
      .string({ required_error: 'Message is required' })
      .trim()
      .min(1, 'Tell the planner what you want to do')
      .max(240, 'Keep your plan request under 240 characters'),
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
  planChatSchema,
  addParticipantSchema,
  removeParticipantSchema,
  confirmMeSchema,
};

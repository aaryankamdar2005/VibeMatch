const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createEventSchema,
  eventIdParamSchema,
  updateEventSchema,
  planChatSchema,
  addParticipantSchema,
  removeParticipantSchema,
  confirmMeSchema,
} = require('../validators/eventValidator');
const {
  createEvent,
  listMyEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  addParticipant,
  removeParticipant,
  confirmParticipation,
  getEventResults,
  searchEventVenues,
  planChat,
} = require('../controllers/eventController');

const router = express.Router();

router.use(requireAuth);

router.post('/', validate(createEventSchema), asyncHandler(createEvent));
router.get('/', asyncHandler(listMyEvents));
router.get('/:id', validate(eventIdParamSchema), asyncHandler(getEvent));
router.patch('/:id', validate(updateEventSchema), asyncHandler(updateEvent));
router.delete('/:id', validate(eventIdParamSchema), asyncHandler(deleteEvent));

router.post('/:id/participants', validate(addParticipantSchema), asyncHandler(addParticipant));
router.patch('/:id/participants/me', validate(confirmMeSchema), asyncHandler(confirmParticipation));
router.delete(
  '/:id/participants/:pid',
  validate(removeParticipantSchema),
  asyncHandler(removeParticipant)
);

router.post('/:id/plan-chat', validate(planChatSchema), asyncHandler(planChat));
router.post('/:id/search', validate(eventIdParamSchema), asyncHandler(searchEventVenues));
router.get('/:id/results', validate(eventIdParamSchema), asyncHandler(getEventResults));

module.exports = router;

const Event = require('../models/Event');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { runEventSearch } = require('../services/searchService');
const { suggestPlanFromMessage } = require('../services/planAssistantService');

const MAX_PARTICIPANTS = 8;

function isOrganizer(event, userId) {
  return event.organizer.toString() === userId.toString();
}

function findParticipantForUser(event, userId) {
  return event.participants.find(
    (p) => p.user && p.user.toString() === userId.toString()
  );
}

/**
 * Verify that the authenticated user is either the event organizer or a participant.
 * Returns the event document or throws 404 / 403.
 */
async function loadAuthorizedEvent(eventId, userId, { requireOrganizer = false } = {}) {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError(404, 'Event not found');
  }

  const organizerMatch = isOrganizer(event, userId);
  const participantMatch = Boolean(findParticipantForUser(event, userId));

  if (!organizerMatch && !participantMatch) {
    throw new AppError(403, 'You do not have access to this event');
  }

  if (requireOrganizer && !organizerMatch) {
    throw new AppError(403, 'Only the event organizer can perform this action');
  }

  return event;
}

/**
 * Serialize an event safely: invited participants never expose coordinates to other users
 * until they confirm participation (Privacy Rule 11).
 */
function serializeEvent(eventDoc) {
  const obj = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : { ...eventDoc };
  delete obj.__v;

  obj.participants = (obj.participants || []).map((p) => {
    if (p.status !== 'confirmed') {
      const copy = { ...p };
      delete copy.location;
      copy.addressText = '';
      return copy;
    }
    return p;
  });

  return obj;
}

async function createEvent(req, res) {
  const { title, scheduledFor } = req.body;
  const organizer = req.user;

  const organizerParticipant = {
    user: organizer._id,
    name: organizer.name,
    avatar: organizer.avatar || '',
    addressText: organizer.home?.addressText || '',
    location: organizer.home?.location || undefined,
    interests: organizer.interests || [],
    status: 'confirmed',
  };

  const event = await Event.create({
    title,
    organizer: organizer._id,
    scheduledFor: scheduledFor || null,
    participants: [organizerParticipant],
    status: 'draft',
  });

  res.status(201).json({ event: serializeEvent(event) });
}

async function listMyEvents(req, res) {
  const userId = req.user._id;
  const events = await Event.find({
    $or: [{ organizer: userId }, { 'participants.user': userId }],
  })
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    events: events.map(serializeEvent),
  });
}

async function getEvent(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id);
  res.status(200).json({ event: serializeEvent(event) });
}

async function updateEvent(req, res) {
  const mutatesDetails = req.body.title !== undefined || req.body.scheduledFor !== undefined;
  const event = await loadAuthorizedEvent(req.params.id, req.user._id, {
    requireOrganizer: mutatesDetails,
  });

  if (req.body.title !== undefined) event.title = req.body.title;
  if (req.body.scheduledFor !== undefined) event.scheduledFor = req.body.scheduledFor;
  if (req.body.plan !== undefined) {
    event.plan = req.body.plan;
    if (event.status === 'done' || event.status === 'failed') {
      event.status = 'draft';
    }
  }

  await event.save();
  res.status(200).json({ event: serializeEvent(event) });
}

async function deleteEvent(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id, {
    requireOrganizer: true,
  });

  await event.deleteOne();
  res.status(200).json({ message: 'Event deleted', deletedId: event._id });
}

async function addParticipant(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id, {
    requireOrganizer: true,
  });

  if (event.participants.length >= MAX_PARTICIPANTS) {
    throw new AppError(409, `Event cannot have more than ${MAX_PARTICIPANTS} participants`);
  }

  // Branch 1: Adding a friend by userId
  if ('userId' in req.body) {
    const { userId } = req.body;

    const isFriend = req.user.friends.some((id) => id.toString() === userId);
    if (!isFriend) {
      throw new AppError(403, 'You can only add users from your friends list');
    }

    const alreadyAdded = event.participants.some(
      (p) => p.user && p.user.toString() === userId
    );
    if (alreadyAdded) {
      throw new AppError(409, 'This friend is already part of the event');
    }

    const friend = await User.findById(userId).select('name avatar interests');
    if (!friend) {
      throw new AppError(404, 'Friend user not found');
    }

    // Privacy Rule 11: invited friends start without exposed coordinates until they confirm
    event.participants.push({
      user: friend._id,
      name: friend.name,
      avatar: friend.avatar || '',
      addressText: '',
      location: undefined,
      interests: friend.interests || [],
      status: 'invited',
    });
  } else {
    // Branch 2: Adding a guest without an account (auto-confirmed)
    const { name, addressText, location, interests } = req.body;
    event.participants.push({
      user: null,
      name,
      addressText,
      location,
      interests: interests || [],
      status: 'confirmed',
    });
  }

  if (event.status === 'done' || event.status === 'failed') {
    event.status = 'draft';
  }

  await event.save();
  res.status(201).json({ event: serializeEvent(event) });
}

async function removeParticipant(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id);
  const { pid } = req.params;

  const target = event.participants.id(pid);
  if (!target) {
    throw new AppError(404, 'Participant not found');
  }

  const organizerMatch = isOrganizer(event, req.user._id);
  const isSelf = target.user && target.user.toString() === req.user._id.toString();

  if (!organizerMatch && !isSelf) {
    throw new AppError(403, 'Only the organizer or the participant themselves can remove this entry');
  }

  if (target.user && target.user.toString() === event.organizer.toString()) {
    throw new AppError(400, 'Organizer cannot be removed from the event; delete the event instead');
  }

  event.participants.pull({ _id: pid });
  if (event.status === 'done' || event.status === 'failed') {
    event.status = 'draft';
  }

  await event.save();
  res.status(200).json({ event: serializeEvent(event) });
}

async function confirmParticipation(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id);
  const participant = findParticipantForUser(event, req.user._id);

  if (!participant) {
    throw new AppError(403, 'You are not a participant of this event');
  }

  participant.status = 'confirmed';
  if (req.user.avatar) {
    participant.avatar = req.user.avatar;
  }

  // Override location if provided; otherwise default to existing or user's saved home location
  if (req.body.location && req.body.addressText) {
    participant.addressText = req.body.addressText;
    participant.location = req.body.location;
  } else if (!participant.location && req.user.home?.location?.coordinates?.length === 2) {
    participant.addressText = req.user.home.addressText || '';
    participant.location = req.user.home.location;
  }

  if (req.body.interests !== undefined) {
    participant.interests = req.body.interests;
  } else if (!participant.interests || participant.interests.length === 0) {
    participant.interests = req.user.interests || [];
  }

  if (event.status === 'done' || event.status === 'failed') {
    event.status = 'draft';
  }

  await event.save();
  res.status(200).json({ event: serializeEvent(event) });
}

async function getEventResults(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id);

  if (!event.results || !event.results.computedAt) {
    throw new AppError(404, 'No search results found for this event yet');
  }

  res.status(200).json({ results: event.results });
}

async function searchEventVenues(req, res) {
  const event = await loadAuthorizedEvent(req.params.id, req.user._id, {
    requireOrganizer: false,
  });

  const updated = await runEventSearch(event, req.user.budget);
  const serialized = serializeEvent(updated);

  res.status(200).json({
    event: serialized,
    results: serialized.results,
  });
}

async function planChat(req, res) {
  await loadAuthorizedEvent(req.params.id, req.user._id);
  const suggestion = suggestPlanFromMessage(req.body.message);
  res.status(200).json(suggestion);
}

module.exports = {
  loadAuthorizedEvent,
  serializeEvent,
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
};

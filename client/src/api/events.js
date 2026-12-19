import { request } from './http';

export function listEvents() {
  return request('/events');
}

export function createEvent(payload) {
  return request('/events', { method: 'POST', body: payload });
}

export function getEvent(eventId) {
  return request(`/events/${eventId}`);
}

export function updateEvent(eventId, payload) {
  return request(`/events/${eventId}`, { method: 'PATCH', body: payload });
}

export function deleteEvent(eventId) {
  return request(`/events/${eventId}`, { method: 'DELETE' });
}

export function addParticipant(eventId, payload) {
  return request(`/events/${eventId}/participants`, { method: 'POST', body: payload });
}

export function removeParticipant(eventId, participantId) {
  return request(`/events/${eventId}/participants/${participantId}`, { method: 'DELETE' });
}

export function confirmParticipation(eventId, payload = {}) {
  return request(`/events/${eventId}/participants/me`, { method: 'PATCH', body: payload });
}

export function searchEventVenues(eventId) {
  return request(`/events/${eventId}/search`, { method: 'POST' });
}

export function sendPlanChat(eventId, message) {
  return request(`/events/${eventId}/plan-chat`, { method: 'POST', body: { message } });
}

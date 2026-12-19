import { request } from './http';

export function listFriends() {
  return request('/friends');
}

export function addFriend(email) {
  return request('/friends', { method: 'POST', body: { email } });
}

export function removeFriend(userId) {
  return request(`/friends/${userId}`, { method: 'DELETE' });
}

import { request } from './http';

export function registerUser(payload) {
  return request('/auth/register', { method: 'POST', body: payload, auth: false });
}

export function loginUser(payload) {
  return request('/auth/login', { method: 'POST', body: payload, auth: false });
}

export function fetchCurrentUser() {
  return request('/auth/me');
}

export function updateProfile(payload) {
  return request('/users/me', { method: 'PATCH', body: payload });
}

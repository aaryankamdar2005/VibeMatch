const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

export const TOKEN_KEY = 'vibe_match_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function mapErrorMessage(status, serverMessage, path, auth) {
  if (status === 401 && auth) {
    return 'Your session expired. Log in again.';
  }
  if (status === 403) {
    if (path.startsWith('/events')) {
      return "You don't have access to this event.";
    }
    return serverMessage || "You don't have access to this resource.";
  }
  if (status === 404) {
    return serverMessage || "We couldn't find that.";
  }
  if (status >= 500) {
    return 'Something went wrong on our side. Try again in a moment.';
  }
  return serverMessage || `Request failed (${status})`;
}

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  const rawText = await res.text();
  let data = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      if (res.ok) {
        throw new ApiError('Something went wrong on our side. Try again in a moment.', 502);
      }
      data = {};
    }
  }

  if (!res.ok) {
    const message = mapErrorMessage(res.status, data?.error?.message, path, auth);
    const details = data?.error?.details || null;

    if (res.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler('Your session expired. Log in again.');
    }

    throw new ApiError(message, res.status, details);
  }

  return data;
}

const { env } = require('../config/env');
const AppError = require('../utils/AppError');
const TtlCache = require('../utils/cache');

const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const PHOTON_SEARCH_URL = 'https://photon.komoot.io/api/';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MIN_REQUEST_INTERVAL_MS = 1100; // Nominatim usage policy: max 1 request/second
const REQUEST_TIMEOUT_MS = 8000;

const geocodeCache = new TtlCache({ maxEntries: 300 });

// Simple promise queue so concurrent requests still respect >= 1.1s between Nominatim calls
let lastRequestAt = 0;
let queue = Promise.resolve();

function enqueueRateLimited(fn) {
  const run = async () => {
    const waitMs = Math.max(0, lastRequestAt + MIN_REQUEST_INTERVAL_MS - Date.now());
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastRequestAt = Date.now();
    return fn();
  };

  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
}

function formatPhotonLabel(props = {}) {
  const parts = [
    props.name,
    props.street,
    props.district || props.suburb || props.locality,
    props.city || props.town || props.village,
    props.state,
    props.country,
  ].filter(Boolean);
  return [...new Set(parts)].join(', ');
}

/**
 * Fallback geocoder using Komoot's public Photon API (OpenStreetMap data, no API key).
 * Helps when shared cloud IPs (e.g., Render free tier) get blocked/429'd by Nominatim.
 */
async function searchPhotonFallback(query) {
  const url = new URL(PHOTON_SEARCH_URL);
  url.searchParams.set('q', query.trim());
  url.searchParams.set('limit', '5');
  url.searchParams.set('lang', 'en');

  let response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        'User-Agent': env.NOMINATIM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AppError(502, 'Geocoding service is unavailable right now. Please try again.');
  }

  if (!response.ok) {
    throw new AppError(502, `Geocoding service returned status ${response.status}`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.features)) {
    throw new AppError(502, 'Unexpected response from geocoding service');
  }

  return data.features
    .slice(0, 5)
    .map((feature) => {
      const coords = feature?.geometry?.coordinates;
      const displayName = formatPhotonLabel(feature?.properties);
      if (!displayName || !Array.isArray(coords) || coords.length < 2) return null;
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      return { displayName, lat, lng };
    })
    .filter(Boolean);
}

/**
 * Search for an address or place name via Nominatim (with Photon fallback on error)
 * and return up to 5 normalized { displayName, lat, lng } results.
 */
async function searchAddress(query) {
  const normalizedKey = query.trim().toLowerCase();
  const cached = geocodeCache.get(normalizedKey);
  if (cached) {
    return cached;
  }

  let results;
  try {
    results = await enqueueRateLimited(async () => {
      const url = new URL(NOMINATIM_SEARCH_URL);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('q', query.trim());
      url.searchParams.set('limit', '5');

      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': env.NOMINATIM_USER_AGENT,
          Accept: 'application/json',
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`Nominatim HTTP ${response.status}`);
      }

      const raw = await response.json();
      if (!Array.isArray(raw)) {
        throw new Error('Unexpected Nominatim payload');
      }

      return raw
        .slice(0, 5)
        .map((item) => ({
          displayName: String(item.display_name || ''),
          lat: Number(item.lat),
          lng: Number(item.lon),
        }))
        .filter((item) => item.displayName && Number.isFinite(item.lat) && Number.isFinite(item.lng));
    });
  } catch (err) {
    console.warn(`[geocode] Nominatim failed (${err.message}); trying Photon fallback`);
    results = await searchPhotonFallback(query);
  }

  geocodeCache.set(normalizedKey, results, CACHE_TTL_MS);
  return results;
}

module.exports = {
  searchAddress,
  searchPhotonFallback,
  geocodeCache,
  enqueueRateLimited,
};

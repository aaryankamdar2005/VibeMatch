const { env } = require('../config/env');
const {
  ACTIVITY_KEYWORDS,
  INTEREST_OSM_TAGS,
  NICHE_ACTIVITY_KEYS,
} = require('../constants/interests');
const {
  MAX_RADIUS_METERS,
  MIN_VENUES,
  OVERPASS_CACHE_TTL_MS,
} = require('../constants/scoring');
const AppError = require('../utils/AppError');
const TtlCache = require('../utils/cache');
const { enqueueRateLimited } = require('./geocodeService');

const overpassCache = new TtlCache({ maxEntries: 200 });
const OVERPASS_TIMEOUT_MS = 12000;
const OVERPASS_MIRROR_URL = 'https://overpass.kumi.systems/api/interpreter';
const NOMINATIM_POI_URL = 'https://nominatim.openstreetmap.org/search';
const PHOTON_POI_URL = 'https://photon.komoot.io/api/';

const INTEREST_PHOTON_QUERIES = {
  coffee: 'cafe',
  food: 'restaurant',
  street_food: 'fast food',
  dessert: 'bakery',
  nightlife: 'bar',
  nature: 'park',
  art: 'museum',
  books: 'bookstore',
  movies: 'cinema',
  board_games: 'board game cafe',
  sports: 'bowling',
  arcade: 'arcade',
  mystery_rooms: 'escape room',
  turf: 'turf',
  go_karting: 'karting',
};

/**
 * Convert an array of user interest keys into a deduplicated list of { key, value } OSM tags.
 */
function collectTagsForInterests(interests) {
  const seen = new Set();
  const tags = [];

  for (const interest of interests || []) {
    const pairs = INTEREST_OSM_TAGS[interest] || [];
    for (const pair of pairs) {
      const id = `${pair.key}=${pair.value}`;
      if (!seen.has(id)) {
        seen.add(id);
        tags.push(pair);
      }
    }
  }

  return tags;
}

/**
 * Build an Overpass QL query for named nodes/ways/relations matching the union of interest tags.
 */
function buildOverpassQuery({ lat, lng, radiusMeters, tags }) {
  const lines = tags.map(
    ({ key, value }) => `  nwr["${key}"="${value}"]["name"](around:${radiusMeters},${lat},${lng});`
  );

  return `[out:json][timeout:30];\n(\n${lines.join('\n')}\n);\nout center tags 100;`;
}

/**
 * Count how many basic contact/address metadata fields are present (0-4) as a data-freshness proxy.
 */
function computeConfidence(tags) {
  if (!tags) return 0;
  let score = 0;
  if (tags.opening_hours) score += 1;
  if (tags.website || tags['contact:website']) score += 1;
  if (tags.phone || tags['contact:phone']) score += 1;
  if (tags['addr:street'] || tags['addr:full'] || tags['addr:housenumber']) score += 1;
  return score;
}

/**
 * Parse raw Overpass elements into normalized, deduplicated venue objects.
 * Deduplicates by `${type}/${id}` because bare numeric IDs can collide between nodes and ways.
 */
function parseOverpassElements(elements) {
  if (!Array.isArray(elements)) return [];

  const seenRefs = new Set();
  const venues = [];

  for (const el of elements) {
    if (!el || !el.type || el.id === undefined || !el.tags || !el.tags.name) {
      continue;
    }

    const name = String(el.tags.name).trim();
    if (!name) continue;

    // Nodes carry top-level lat/lon; ways & relations carry center.lat/center.lon
    const lat = el.type === 'node' ? Number(el.lat) : Number(el.center?.lat);
    const lng = el.type === 'node' ? Number(el.lon) : Number(el.center?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const ref = `${el.type}/${el.id}`;
    if (seenRefs.has(ref)) continue;
    seenRefs.add(ref);

    const categories = [];
    for (const key of ['amenity', 'shop', 'leisure', 'tourism']) {
      if (el.tags[key]) {
        categories.push(`${key}=${el.tags[key]}`);
      }
    }

    venues.push({
      ref,
      name,
      lat,
      lng,
      categories,
      tags: el.tags,
      confidence: computeConfidence(el.tags),
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }

  return venues;
}

async function fetchNominatimFallbackVenues({ center, radiusMeters, tags, interests = [] }) {
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.max(0.1, Math.cos((center.lat * Math.PI) / 180)));
  const viewbox = [
    (center.lng - dLng).toFixed(4),
    (center.lat + dLat).toFixed(4),
    (center.lng + dLng).toFixed(4),
    (center.lat - dLat).toFixed(4),
  ].join(',');

  const seenRefs = new Set();
  const venues = [];

  // Build query targets: OSM [key=value] tags plus optional keyword queries for niche venues like turfs/escape rooms
  const queries = tags.slice(0, 5).map(({ key, value }) => ({
    q: `[${key}=${value}]`,
    category: `${key}=${value}`,
  }));

  for (const interest of interests) {
    const kw = ACTIVITY_KEYWORDS[interest];
    if (kw) {
      queries.push({
        q: kw.keyword,
        category: `${kw.tag.key}=${kw.tag.value}`,
      });
    }
  }

  for (const entry of queries) {
    const runFetch = async () => {
      const url = new URL(NOMINATIM_POI_URL);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('q', entry.q);
      url.searchParams.set('viewbox', viewbox);
      url.searchParams.set('bounded', '1');
      url.searchParams.set('extratags', '1');
      url.searchParams.set('limit', '20');

      const res = await fetch(url.toString(), {
        headers: {
          'User-Agent': env.NOMINATIM_USER_AGENT,
          Accept: 'application/json',
          'Accept-Language': 'en',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        throw new Error(`Nominatim POI HTTP ${res.status}`);
      }
      return res.json();
    };

    const raw = env.isTest ? await runFetch() : await enqueueRateLimited(runFetch);
    if (!Array.isArray(raw)) continue;

    for (const item of raw) {
      const name = item.name ? String(item.name).trim() : '';
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!name || !item.osm_type || !item.osm_id || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        continue;
      }

      const ref = `${item.osm_type}/${item.osm_id}`;
      if (seenRefs.has(ref)) continue;
      seenRefs.add(ref);

      const extra = item.extratags || {};
      venues.push({
        ref,
        name,
        lat,
        lng,
        categories: [entry.category],
        tags: extra,
        confidence: computeConfidence(extra),
        osmUrl: `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`,
      });
    }
  }

  return venues;
}

async function fetchPhotonFallbackVenues({ center, radiusMeters, tags, interests = [] }) {
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.max(0.1, Math.cos((center.lat * Math.PI) / 180)));
  // Photon bbox order: minLon,minLat,maxLon,maxLat
  const bbox = [
    (center.lng - dLng).toFixed(4),
    (center.lat - dLat).toFixed(4),
    (center.lng + dLng).toFixed(4),
    (center.lat + dLat).toFixed(4),
  ].join(',');

  const queries = [];
  for (const interest of interests) {
    const q = INTEREST_PHOTON_QUERIES[interest];
    const tagPairs = INTEREST_OSM_TAGS[interest] || [];
    if (q && tagPairs[0]) {
      queries.push({ q, category: `${tagPairs[0].key}=${tagPairs[0].value}` });
    }
  }
  if (queries.length === 0) {
    for (const pair of tags.slice(0, 4)) {
      queries.push({ q: pair.value.replace(/_/g, ' '), category: `${pair.key}=${pair.value}` });
    }
  }

  const seenRefs = new Set();
  const venues = [];

  for (const entry of queries.slice(0, 6)) {
    const url = new URL(PHOTON_POI_URL);
    url.searchParams.set('q', entry.q);
    url.searchParams.set('lat', String(center.lat));
    url.searchParams.set('lon', String(center.lng));
    url.searchParams.set('bbox', bbox);
    url.searchParams.set('limit', '20');
    url.searchParams.set('lang', 'en');

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': env.NOMINATIM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`Photon POI HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.features)) continue;

    for (const feature of data.features) {
      const props = feature?.properties || {};
      const coords = feature?.geometry?.coordinates;
      const name = props.name ? String(props.name).trim() : '';
      if (!name || !Array.isArray(coords) || coords.length < 2) continue;
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const osmType =
        props.osm_type === 'N'
          ? 'node'
          : props.osm_type === 'W'
            ? 'way'
            : props.osm_type === 'R'
              ? 'relation'
              : 'node';
      const osmId = props.osm_id || `${lat.toFixed(4)}_${lng.toFixed(4)}`;
      const ref = `${osmType}/${osmId}`;
      if (seenRefs.has(ref)) continue;
      seenRefs.add(ref);

      const category =
        props.osm_key && props.osm_value
          ? `${props.osm_key}=${props.osm_value}`
          : entry.category;
      const syntheticTags = props.street ? { 'addr:street': props.street } : {};

      venues.push({
        ref,
        name,
        lat,
        lng,
        categories: [category, entry.category].filter((v, i, arr) => v && arr.indexOf(v) === i),
        tags: syntheticTags,
        confidence: computeConfidence(syntheticTags),
        osmUrl: props.osm_id
          ? `https://www.openstreetmap.org/${osmType}/${props.osm_id}`
          : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
      });
    }
  }

  return venues;
}

async function queryOverpassEndpoint(endpointUrl, query) {
  const response = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': env.NOMINATIM_USER_AGENT,
    },
    body: `data=${encodeURIComponent(query)}`,
    signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new AppError(502, `Venue service returned status ${response.status}`);
  }

  const data = await response.json().catch(() => null);
  if (!data || !Array.isArray(data.elements)) {
    throw new AppError(502, 'Venue service returned an unexpected response.');
  }

  return parseOverpassElements(data.elements);
}

async function fetchOverpassVenues({ center, radiusMeters, tags, interests = [] }) {
  const tagKey = [...tags.map((t) => `${t.key}=${t.value}`), ...interests]
    .sort()
    .join(',');
  const cacheKey = `${center.lat.toFixed(3)},${center.lng.toFixed(3)}:${radiusMeters}:${tagKey}`;

  const cached = overpassCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const query = buildOverpassQuery({
    lat: center.lat,
    lng: center.lng,
    radiusMeters,
    tags,
  });

  const endpoints = [env.OVERPASS_URL];
  if (!env.isTest && env.OVERPASS_URL !== OVERPASS_MIRROR_URL) {
    endpoints.push(OVERPASS_MIRROR_URL);
  }

  let overpassErr = null;
  for (const endpoint of endpoints) {
    try {
      const venues = await queryOverpassEndpoint(endpoint, query);
      overpassCache.set(cacheKey, venues, OVERPASS_CACHE_TTL_MS);
      return venues;
    } catch (err) {
      overpassErr = err;
      if (!env.isTest) {
        console.warn(`[overpass] ${endpoint} failed (${err.message})`);
      }
    }
  }

  // Fall back to Nominatim bounded tag/keyword search when public Overpass mirrors fail
  try {
    const fallbackVenues = await fetchNominatimFallbackVenues({
      center,
      radiusMeters,
      tags,
      interests,
    });
    overpassCache.set(cacheKey, fallbackVenues, OVERPASS_CACHE_TTL_MS);
    return fallbackVenues;
  } catch (nominatimErr) {
    if (!env.isTest) {
      console.warn(`[overpass] Nominatim fallback failed (${nominatimErr.message}); trying Photon`);
    }
  }

  // Final cloud-friendly fallback: Komoot Photon API (OSM data, zero API key)
  if (!env.isTest) {
    try {
      const photonVenues = await fetchPhotonFallbackVenues({
        center,
        radiusMeters,
        tags,
        interests,
      });
      overpassCache.set(cacheKey, photonVenues, OVERPASS_CACHE_TTL_MS);
      return photonVenues;
    } catch (photonErr) {
      console.warn(`[overpass] Photon fallback failed (${photonErr.message})`);
    }
  }

  if (overpassErr instanceof AppError) {
    throw overpassErr;
  }
  throw new AppError(502, 'Venue service is busy or timed out. Please try again.');
}

/**
 * Search Overpass around the center, expanding radius (1x, 1.5x, 2x up to 5000m) if fewer than
 * MIN_VENUES are found. For niche destination activities (e.g. mystery rooms, go-karting, turfs),
 * performs one wider 15 km pass if < 3 venues are found inside 5 km.
 */
async function searchVenuesAroundCenter({ center, initialRadiusMeters, interests }) {
  const tags = collectTagsForInterests(interests);
  if (tags.length === 0) {
    return { venues: [], radiusMeters: initialRadiusMeters };
  }

  const triedRadii = new Set();
  let lastRadius = initialRadiusMeters;
  let venues = [];

  for (const factor of [1, 1.5, 2]) {
    const radiusMeters = Math.min(Math.round(initialRadiusMeters * factor), MAX_RADIUS_METERS);
    if (triedRadii.has(radiusMeters)) {
      continue;
    }
    triedRadii.add(radiusMeters);
    lastRadius = radiusMeters;

    venues = await fetchOverpassVenues({ center, radiusMeters, tags, interests });
    if (venues.length >= MIN_VENUES || radiusMeters >= MAX_RADIUS_METERS) {
      break;
    }
  }

  const hasNicheActivity = (interests || []).some((key) => NICHE_ACTIVITY_KEYS.has(key));
  if (hasNicheActivity && venues.length < 3 && !env.isTest) {
    lastRadius = 15000;
    venues = await fetchOverpassVenues({ center, radiusMeters: 15000, tags, interests });
  }

  return {
    venues,
    radiusMeters: lastRadius,
  };
}

module.exports = {
  collectTagsForInterests,
  buildOverpassQuery,
  parseOverpassElements,
  computeConfidence,
  searchVenuesAroundCenter,
  overpassCache,
};

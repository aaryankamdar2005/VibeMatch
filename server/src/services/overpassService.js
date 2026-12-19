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
const NOMINATIM_POI_URL = 'https://nominatim.openstreetmap.org/search';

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

  try {
    const response = await fetch(env.OVERPASS_URL, {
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

    const venues = parseOverpassElements(data.elements);
    overpassCache.set(cacheKey, venues, OVERPASS_CACHE_TTL_MS);
    return venues;
  } catch (overpassErr) {
    // Fall back to Nominatim bounded tag/keyword search when public Overpass is overloaded or down
    try {
      const fallbackVenues = await fetchNominatimFallbackVenues({
        center,
        radiusMeters,
        tags,
        interests,
      });
      overpassCache.set(cacheKey, fallbackVenues, OVERPASS_CACHE_TTL_MS);
      return fallbackVenues;
    } catch {
      if (overpassErr instanceof AppError) {
        throw overpassErr;
      }
      throw new AppError(502, 'Venue service is busy or timed out. Please try again.');
    }
  }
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

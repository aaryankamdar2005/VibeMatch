const { env } = require('../config/env');
const {
  ESTIMATED_DETOUR_FACTOR,
  ESTIMATED_SPEED_KMH,
} = require('../constants/scoring');
const { haversineMeters } = require('../utils/geo');

const OSRM_TIMEOUT_MS = 10000;
const ESTIMATED_SPEED_MPS = (ESTIMATED_SPEED_KMH * 1000) / 3600;

/**
 * Estimate driving duration in seconds between two { lat, lng } points using
 * haversine distance multiplied by a road detour factor at an average urban speed.
 */
function estimatePairSeconds(origin, destination) {
  const meters = haversineMeters(origin, destination);
  return Math.round((meters * ESTIMATED_DETOUR_FACTOR) / ESTIMATED_SPEED_MPS);
}

function estimateTravelMatrix(origins, destinations) {
  return origins.map((origin) =>
    destinations.map((dest) => estimatePairSeconds(origin, dest))
  );
}

/**
 * Build an OSRM table URL. OSRM expects coordinates in `lng,lat` order separated by `;`.
 */
function buildOsrmTableUrl(origins, destinations) {
  const allPoints = [...origins, ...destinations];
  const coordList = allPoints.map((p) => `${p.lng},${p.lat}`).join(';');
  const sources = origins.map((_, idx) => idx).join(';');
  const destOffset = origins.length;
  const destIndexes = destinations.map((_, idx) => destOffset + idx).join(';');

  return `${env.OSRM_BASE_URL}/table/v1/driving/${coordList}?sources=${sources}&destinations=${destIndexes}&annotations=duration`;
}

/**
 * Query the public OSRM table endpoint for real driving durations (seconds) between
 * each participant (source) and each shortlisted venue (destination).
 * Falls back cleanly to straight-line estimates if OSRM times out or fails.
 */
async function getTravelTimeMatrix(origins, destinations) {
  if (!origins.length || !destinations.length) {
    return { durations: [], routingSource: 'osrm' };
  }

  const url = buildOsrmTableUrl(origins, destinations);

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': env.NOMINATIM_USER_AGENT,
      },
      signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`OSRM HTTP ${response.status}`);
    }

    const data = await response.json();
    if (
      data.code !== 'Ok' ||
      !Array.isArray(data.durations) ||
      data.durations.length !== origins.length
    ) {
      throw new Error('Invalid OSRM table response');
    }

    // Fill any null, non-finite, or negative duration cells with straight-line estimates
    const durations = data.durations.map((row, pIdx) => {
      if (!Array.isArray(row) || row.length !== destinations.length) {
        throw new Error('Mismatched OSRM row length');
      }
      return row.map((seconds, cIdx) =>
        typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0
          ? Math.round(seconds)
          : estimatePairSeconds(origins[pIdx], destinations[cIdx])
      );
    });

    return {
      durations,
      routingSource: 'osrm',
    };
  } catch (err) {
    return {
      durations: estimateTravelMatrix(origins, destinations),
      routingSource: 'estimated',
    };
  }
}

module.exports = {
  estimatePairSeconds,
  estimateTravelMatrix,
  buildOsrmTableUrl,
  getTravelTimeMatrix,
};

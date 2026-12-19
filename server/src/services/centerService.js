const {
  MIN_RADIUS_METERS,
  MAX_RADIUS_METERS,
  RADIUS_SPREAD_FACTOR,
} = require('../constants/scoring');
const { haversineMeters, clamp } = require('../utils/geo');

/**
 * Compute the geometric median of a set of { lat, lng } points using Weiszfeld's algorithm.
 * Unlike a plain arithmetic mean, the geometric median resists being pulled heavily toward one
 * far-away outlier participant.
 */
function computeGeometricMedian(points, iterations = 20) {
  if (!Array.isArray(points) || points.length === 0) {
    throw new Error('At least one point is required to compute a center');
  }

  if (points.length === 1) {
    return { lat: points[0].lat, lng: points[0].lng };
  }

  // Start at the arithmetic centroid
  let current = {
    lat: points.reduce((sum, p) => sum + p.lat, 0) / points.length,
    lng: points.reduce((sum, p) => sum + p.lng, 0) / points.length,
  };

  // Scale longitude by cos(lat) so degree distances in east-west match north-south locally
  const cosLat = Math.max(0.1, Math.cos((current.lat * Math.PI) / 180));

  for (let iter = 0; iter < iterations; iter += 1) {
    let weightedLat = 0;
    let weightedLng = 0;
    let weightSum = 0;
    let exactMatch = null;

    for (const p of points) {
      const dLat = p.lat - current.lat;
      const dLng = (p.lng - current.lng) * cosLat;
      const dist = Math.hypot(dLat, dLng);

      if (dist < 1e-9) {
        exactMatch = p;
        continue;
      }

      const weight = 1 / dist;
      weightedLat += p.lat * weight;
      weightedLng += p.lng * weight;
      weightSum += weight;
    }

    // If all points are identical to the current estimate, we have converged
    if (weightSum === 0) {
      return exactMatch ? { lat: exactMatch.lat, lng: exactMatch.lng } : current;
    }

    // If current estimate lands directly on a point with 2+ points, stop if it's optimal or keep iterating
    if (exactMatch && points.length === 2) {
      // Any point on the segment between 2 points minimizes total distance; midpoint is fairest
      return {
        lat: (points[0].lat + points[1].lat) / 2,
        lng: (points[0].lng + points[1].lng) / 2,
      };
    }

    current = {
      lat: weightedLat / weightSum,
      lng: weightedLng / weightSum,
    };
  }

  return current;
}

/**
 * Compute the meetup center, maximum participant distance from center, and initial search radius.
 */
function computeSearchGeometry(points) {
  const center = computeGeometricMedian(points);
  const maxDistanceMeters = points.reduce(
    (max, p) => Math.max(max, haversineMeters(center, p)),
    0
  );

  const initialRadiusMeters = clamp(
    Math.round(RADIUS_SPREAD_FACTOR * maxDistanceMeters),
    MIN_RADIUS_METERS,
    MAX_RADIUS_METERS
  );

  return {
    center,
    maxDistanceKm: maxDistanceMeters / 1000,
    initialRadiusMeters,
  };
}

module.exports = {
  computeGeometricMedian,
  computeSearchGeometry,
};

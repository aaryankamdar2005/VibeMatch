const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Compute great-circle distance in meters between two { lat, lng } points using Haversine.
 */
function haversineMeters(a, b) {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_METERS * c;
}

function haversineKm(a, b) {
  return haversineMeters(a, b) / 1000;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Convert a GeoJSON Point ({ coordinates: [lng, lat] }) into { lat, lng }.
 * Centralizes coordinate ordering to avoid [lng, lat] vs { lat, lng } mix-ups.
 */
function toLatLng(geoPoint) {
  if (!geoPoint || !Array.isArray(geoPoint.coordinates) || geoPoint.coordinates.length !== 2) {
    return null;
  }
  const [lng, lat] = geoPoint.coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { lat, lng };
}

module.exports = {
  haversineMeters,
  haversineKm,
  clamp,
  toLatLng,
};

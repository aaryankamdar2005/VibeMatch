/**
 * Tunable constants and weights for the meetup search pipeline.
 * All weights and limits live here so scoring behavior is easy to inspect and adjust.
 */
const MAX_SPREAD_KM = 60;
const MIN_RADIUS_METERS = 1500;
const MAX_RADIUS_METERS = 5000;
const RADIUS_SPREAD_FACTOR = 0.35;
const MIN_VENUES = 8;
const SHORTLIST_SIZE = 25;

const MAX_ACCEPTABLE_SECONDS = 3600; // 60 minutes max comfortable travel time
const ESTIMATED_DETOUR_FACTOR = 1.4; // road-to-straight-line multiplier when OSRM is unavailable
const ESTIMATED_SPEED_KMH = 30;

const SCORING_WEIGHTS = {
  coverage: 0.4,
  convenience: 0.3,
  fairness: 0.3,
};

const OVERPASS_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

module.exports = {
  MAX_SPREAD_KM,
  MIN_RADIUS_METERS,
  MAX_RADIUS_METERS,
  RADIUS_SPREAD_FACTOR,
  MIN_VENUES,
  SHORTLIST_SIZE,
  MAX_ACCEPTABLE_SECONDS,
  ESTIMATED_DETOUR_FACTOR,
  ESTIMATED_SPEED_KMH,
  SCORING_WEIGHTS,
  OVERPASS_CACHE_TTL_MS,
};

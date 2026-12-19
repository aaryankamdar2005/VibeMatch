const { MAX_SPREAD_KM, SHORTLIST_SIZE } = require('../constants/scoring');
const AppError = require('../utils/AppError');
const { haversineMeters, toLatLng } = require('../utils/geo');
const { computeSearchGeometry } = require('./centerService');
const { searchVenuesAroundCenter } = require('./overpassService');
const { getTravelTimeMatrix } = require('./routingService');
const { scoreCandidates } = require('./scoringService');

/**
 * Shortlist the closest venues by total straight-line distance across all participants.
 * Keeping the shortlist capped at 25 keeps public OSRM table requests compact and fast.
 */
function shortlistVenues(venues, participantPoints, limit = SHORTLIST_SIZE) {
  return [...venues]
    .map((venue) => {
      const totalStraightMeters = participantPoints.reduce(
        (sum, p) => sum + haversineMeters(p, venue),
        0
      );
      return { venue, totalStraightMeters };
    })
    .sort((a, b) => {
      if (a.totalStraightMeters !== b.totalStraightMeters) {
        return a.totalStraightMeters - b.totalStraightMeters;
      }
      return a.venue.ref.localeCompare(b.venue.ref);
    })
    .slice(0, limit)
    .map((entry) => entry.venue);
}

/**
 * Execute the full meetup venue search pipeline for an event and persist results.
 */
async function runEventSearch(event, organizerBudget = null) {
  // 1. Collect confirmed participants with valid coordinates
  const locatedParticipants = (event.participants || [])
    .map((p) => ({
      name: p.name,
      interests: p.interests || [],
      status: p.status,
      point: toLatLng(p.location),
    }))
    .filter((p) => p.status === 'confirmed' && p.point !== null);

  if (locatedParticipants.length < 2) {
    throw new AppError(
      422,
      'At least 2 confirmed participants with saved locations are required to search'
    );
  }

  const useCustomPlan =
    event.plan?.mode === 'custom' &&
    Array.isArray(event.plan.interests) &&
    event.plan.interests.length > 0;

  const effectiveParticipants = useCustomPlan
    ? locatedParticipants.map((p) => ({ ...p, interests: event.plan.interests }))
    : locatedParticipants;

  const unionInterests = useCustomPlan
    ? [...new Set(event.plan.interests)]
    : [...new Set(locatedParticipants.flatMap((p) => p.interests || []))];

  if (unionInterests.length === 0) {
    throw new AppError(
      422,
      'Pick a custom plan or select at least one interest on confirmed participants before searching'
    );
  }

  const points = locatedParticipants.map((p) => p.point);

  // 2. Geometric median center + initial radius
  const { center, maxDistanceKm, initialRadiusMeters } = computeSearchGeometry(points);

  // 3. Spread guard
  if (maxDistanceKm > MAX_SPREAD_KM) {
    throw new AppError(
      422,
      'This group is too spread out for a single meetup spot'
    );
  }

  event.status = 'searching';
  await event.save();

  try {
    // 4-5. Overpass venue search with radius expansion
    const { venues, radiusMeters } = await searchVenuesAroundCenter({
      center,
      initialRadiusMeters,
      interests: unionInterests,
    });

    // 6. Shortlist top 25 closest venues
    const shortlist = shortlistVenues(venues, points, SHORTLIST_SIZE);

    let candidates = [];
    let routingSource = 'osrm';

    if (shortlist.length > 0) {
      // 7. Real driving travel times via OSRM (or straight-line fallback)
      const routing = await getTravelTimeMatrix(points, shortlist);
      routingSource = routing.routingSource;

      // 8. Score and rank candidates
      candidates = scoreCandidates({
        candidates: shortlist,
        participants: effectiveParticipants,
        durations: routing.durations,
        groupBudget: organizerBudget,
        planLabel: useCustomPlan ? event.plan.label || 'Custom plan' : '',
      });
    }

    const winnerRef = candidates.length > 0 ? candidates[0].ref : null;

    event.results = {
      center,
      radiusMeters,
      routingSource,
      candidates,
      winnerRef,
      computedAt: new Date(),
    };
    event.status = 'done';
    await event.save();

    return event;
  } catch (err) {
    event.status = 'failed';
    await event.save();
    throw err;
  }
}

module.exports = {
  shortlistVenues,
  runEventSearch,
};

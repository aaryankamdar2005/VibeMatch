const { INTEREST_OSM_TAGS } = require('../constants/interests');
const {
  MAX_ACCEPTABLE_SECONDS,
  SCORING_WEIGHTS,
} = require('../constants/scoring');
const { clamp } = require('../utils/geo');

function doesVenueMatchInterest(venueCategories, interest) {
  const tagPairs = INTEREST_OSM_TAGS[interest] || [];
  return tagPairs.some(({ key, value }) =>
    venueCategories.includes(`${key}=${value}`)
  );
}

/**
 * Tiny documented heuristic for budget alignment (OSM has sparse price tags, so this only
 * nudges score by at most +2 when a clear venue-type cue aligns with the organizer's budget).
 */
function computeBudgetBonus(categories, groupBudget) {
  if (!groupBudget) return 0;
  if (
    groupBudget === 'low' &&
    categories.some((c) =>
      ['leisure=park', 'leisure=garden', 'amenity=library', 'amenity=fast_food', 'amenity=food_court'].includes(c)
    )
  ) {
    return 2;
  }
  if (
    groupBudget === 'high' &&
    categories.some((c) => ['amenity=restaurant', 'amenity=bar'].includes(c))
  ) {
    return 1;
  }
  return 0;
}

/**
 * Generate plain-English explanations for why a venue ranked where it did.
 */
function buildReasons({ participants, matched, travelSeconds, confidence, planLabel = '' }) {
  const reasons = [];
  const totalParticipants = participants.length;
  const coveredCount = matched.filter((m) => m.length > 0).length;

  if (planLabel) {
    reasons.push(`Matches event plan: ${planLabel}`);
  } else if (coveredCount === totalParticipants) {
    reasons.push(`Matches interests for all ${totalParticipants} participants`);
  } else {
    reasons.push(`Matches interests for ${coveredCount} of ${totalParticipants} people`);
  }

  // Highlight any shared interest liked by 2+ participants when scoring by profile interests
  if (!planLabel) {
    const interestToNames = new Map();
    participants.forEach((p, idx) => {
      for (const interest of matched[idx]) {
        if (!interestToNames.has(interest)) interestToNames.set(interest, []);
        interestToNames.get(interest).push(p.name.split(' ')[0]);
      }
    });

    for (const [interest, names] of interestToNames.entries()) {
      const label = interest.replace(/_/g, ' ');
      if (names.length >= 2) {
        reasons.push(`${names.slice(0, 2).join(' and ')} both like ${label}`);
        break;
      }
    }
  }

  const maxSec = Math.max(...travelSeconds);
  const minSec = Math.min(...travelSeconds);
  const maxMin = Math.round(maxSec / 60);
  const spreadMin = Math.round((maxSec - minSec) / 60);

  reasons.push(
    maxMin <= 1 ? 'Within 1 min travel for everyone' : `Longest trip is ${maxMin} min`
  );
  reasons.push(
    spreadMin <= 1
      ? 'Everyone has nearly the same travel time'
      : `Travel times are within ${spreadMin} min of each other`
  );

  if (confidence >= 3) {
    reasons.push('OpenStreetMap listing includes contact/hours details');
  }

  return reasons;
}

/**
 * Score a single candidate venue against the group's interests and travel durations.
 * Returns null if coverage === 0 (matches nobody's interests).
 */
function scoreCandidate({ venue, participants, travelSeconds, groupBudget = null, planLabel = '' }) {
  const n = participants.length;
  if (n === 0) return null;

  const matched = participants.map((p) =>
    (p.interests || []).filter((interest) =>
      doesVenueMatchInterest(venue.categories || [], interest)
    )
  );

  const coveredCount = matched.filter((list) => list.length >= 1).length;
  const coverage = coveredCount / n;

  // Exclude venues that satisfy none of the participants' interests
  if (coverage === 0) {
    return null;
  }

  const maxTravel = Math.max(...travelSeconds);
  const minTravel = Math.min(...travelSeconds);

  const convenience = 1 - clamp(maxTravel / MAX_ACCEPTABLE_SECONDS, 0, 1);
  const fairness = maxTravel === 0 ? 1 : 1 - (maxTravel - minTravel) / maxTravel;

  const baseScore = Math.round(
    100 *
      (SCORING_WEIGHTS.coverage * coverage +
        SCORING_WEIGHTS.convenience * convenience +
        SCORING_WEIGHTS.fairness * fairness)
  );

  const bonus = computeBudgetBonus(venue.categories || [], groupBudget);
  const score = clamp(baseScore + bonus, 0, 100);

  return {
    ref: venue.ref,
    name: venue.name,
    lat: venue.lat,
    lng: venue.lng,
    categories: venue.categories || [],
    matched,
    travelSeconds,
    score,
    coverage,
    maxTravel,
    reasons: buildReasons({
      participants,
      matched,
      travelSeconds,
      confidence: venue.confidence || 0,
      planLabel,
    }),
    confidence: venue.confidence || 0,
    osmUrl: venue.osmUrl,
  };
}

/**
 * Score and deterministically sort all shortlisted candidates.
 * Tie-breakers: higher score -> higher coverage -> lower max travel time -> higher confidence -> ref.
 */
function scoreCandidates({ candidates, participants, durations, groupBudget = null, planLabel = '' }) {
  const scored = [];

  candidates.forEach((venue, cIdx) => {
    const travelSeconds = participants.map((_, pIdx) => durations[pIdx][cIdx]);
    const result = scoreCandidate({ venue, participants, travelSeconds, groupBudget, planLabel });
    if (result) {
      scored.push(result);
    }
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.coverage !== a.coverage) return b.coverage - a.coverage;
    if (a.maxTravel !== b.maxTravel) return a.maxTravel - b.maxTravel;
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return a.ref.localeCompare(b.ref);
  });

  // Strip internal sorting fields before persisting to MongoDB
  return scored.map(({ coverage, maxTravel, ...publicFields }) => publicFields);
}

module.exports = {
  doesVenueMatchInterest,
  scoreCandidate,
  scoreCandidates,
};

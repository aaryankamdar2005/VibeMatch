/**
 * Deterministic, zero-API-key Plan Assistant that maps natural-language hangout ideas
 * and pre-suggested plans into structured Event plan overrides (no external LLM required).
 */
const PLAN_PRESETS = [
  {
    id: 'mystery_rooms',
    label: 'Mystery rooms hangout',
    summary: 'Escape rooms & puzzle adventures near the middle.',
    interests: ['mystery_rooms'],
  },
  {
    id: 'turf',
    label: 'Turf football / cricket',
    summary: 'Sports turfs, pitches, and sports centres.',
    interests: ['turf'],
  },
  {
    id: 'go_karting',
    label: 'Go-karting',
    summary: 'Karting tracks and racing arenas.',
    interests: ['go_karting'],
  },
  {
    id: 'arcade_bowling',
    label: 'Arcade & bowling',
    summary: 'Amusement arcades, bowling alleys, and gaming zones.',
    interests: ['arcade', 'sports'],
  },
  {
    id: 'coffee_games',
    label: 'Coffee & board games',
    summary: 'Relaxed cafes and board game spots.',
    interests: ['coffee', 'board_games'],
  },
  {
    id: 'street_food_dessert',
    label: 'Street food & dessert',
    summary: 'Quick bites, bakeries, and ice cream.',
    interests: ['street_food', 'dessert'],
  },
];

const KEYWORD_RULES = [
  {
    pattern: /\b(mystery|escape\s*room|escape\s*game|puzzle)\b/i,
    interest: 'mystery_rooms',
    label: 'Mystery rooms',
  },
  {
    pattern: /\b(turf|football|futsal|cricket|pitch|box\s*cricket)\b/i,
    interest: 'turf',
    label: 'Turf & sports',
  },
  {
    pattern: /\b(kart|karting|go[\s-]*kart|racing)\b/i,
    interest: 'go_karting',
    label: 'Go-karting',
  },
  {
    pattern: /\b(arcade|gaming|game\s*zone|smaaash|vr)\b/i,
    interest: 'arcade',
    label: 'Arcade',
  },
  {
    pattern: /\b(bowl|bowling|badminton|tennis|gym)\b/i,
    interest: 'sports',
    label: 'Sports & bowling',
  },
  {
    pattern: /\b(board\s*game|chess|catan|tabletop)\b/i,
    interest: 'board_games',
    label: 'Board games',
  },
  {
    pattern: /\b(coffee|cafe|chai|tea|espresso|matcha)\b/i,
    interest: 'coffee',
    label: 'Coffee & cafes',
  },
  {
    pattern: /\b(street\s*food|chaat|burger|pizza|fast\s*food|snack|shawarma|roll)\b/i,
    interest: 'street_food',
    label: 'Street food',
  },
  {
    pattern: /\b(dinner|lunch|brunch|restaurant|dine|food|eat|biryani)\b/i,
    interest: 'food',
    label: 'Restaurants',
  },
  {
    pattern: /\b(dessert|ice\s*cream|bakery|cake|waffle|sweet|pastry)\b/i,
    interest: 'dessert',
    label: 'Dessert & bakery',
  },
  {
    pattern: /\b(bar|pub|drinks|cocktail|beer|nightlife|club)\b/i,
    interest: 'nightlife',
    label: 'Nightlife',
  },
  {
    pattern: /\b(park|walk|garden|nature|picnic|lake)\b/i,
    interest: 'nature',
    label: 'Parks & nature',
  },
  {
    pattern: /\b(movie|cinema|film|theatre|imax)\b/i,
    interest: 'movies',
    label: 'Movies',
  },
  {
    pattern: /\b(books|bookstore|bookshop|library|reading)\b/i,
    interest: 'books',
    label: 'Books',
  },
  {
    pattern: /\b(museum|art|gallery|exhibition)\b/i,
    interest: 'art',
    label: 'Art & museums',
  },
];

/**
 * Parse a user's hangout idea into a structured event plan override + plain-English response.
 */
function suggestPlanFromMessage(rawMessage = '') {
  const text = String(rawMessage || '').trim();

  if (/\b(profile|saved|default|everyone'?s\s+interests?)\b/i.test(text)) {
    return {
      reply:
        "Got it — I'll match venues using everyone's saved profile interests instead of a single custom activity.",
      suggestedPlan: {
        mode: 'profiles',
        label: 'Group profile interests',
        interests: [],
      },
      presets: PLAN_PRESETS,
    };
  }

  const matchedInterests = [];
  const matchedLabels = [];

  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(text)) {
      if (!matchedInterests.includes(rule.interest)) {
        matchedInterests.push(rule.interest);
        matchedLabels.push(rule.label);
      }
    }
  }

  if (matchedInterests.length === 0) {
    return {
      reply:
        'Try mentioning what you feel like doing — for example "mystery rooms", "turf cricket", "go-karting", "arcade", or "coffee and board games" — or pick one of the preset plans below.',
      suggestedPlan: null,
      presets: PLAN_PRESETS,
    };
  }

  const limitedInterests = matchedInterests.slice(0, 4);
  const label = matchedLabels.slice(0, 3).join(' + ');
  const nicheHint = limitedInterests.some((i) => i === 'go_karting' || i === 'mystery_rooms')
    ? ' Note: OpenStreetMap has fewer niche listings than cafes, so I will widen the search up to 15 km if needed.'
    : '';

  return {
    reply: `Plan ready: ${label}. Click "Apply plan" to search for these spots instead of relying on profile interests.${nicheHint}`,
    suggestedPlan: {
      mode: 'custom',
      label,
      interests: limitedInterests,
    },
    presets: PLAN_PRESETS,
  };
}

module.exports = {
  PLAN_PRESETS,
  suggestPlanFromMessage,
};

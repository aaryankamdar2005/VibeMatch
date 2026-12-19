/**
 * Allowed user/event interests mapped to OpenStreetMap Overpass tag pairs.
 * Kept as one data object so adding an interest or activity is a single-line change.
 */
const INTEREST_OSM_TAGS = {
  coffee: [{ key: 'amenity', value: 'cafe' }],
  food: [{ key: 'amenity', value: 'restaurant' }],
  street_food: [
    { key: 'amenity', value: 'fast_food' },
    { key: 'amenity', value: 'food_court' },
  ],
  dessert: [
    { key: 'amenity', value: 'ice_cream' },
    { key: 'shop', value: 'bakery' },
    { key: 'shop', value: 'pastry' },
  ],
  nightlife: [
    { key: 'amenity', value: 'bar' },
    { key: 'amenity', value: 'pub' },
  ],
  nature: [
    { key: 'leisure', value: 'park' },
    { key: 'leisure', value: 'garden' },
  ],
  art: [
    { key: 'tourism', value: 'museum' },
    { key: 'tourism', value: 'gallery' },
  ],
  books: [
    { key: 'amenity', value: 'library' },
    { key: 'shop', value: 'books' },
  ],
  movies: [{ key: 'amenity', value: 'cinema' }],
  board_games: [
    { key: 'shop', value: 'games' },
    { key: 'amenity', value: 'cafe' },
  ],
  sports: [
    { key: 'leisure', value: 'sports_centre' },
    { key: 'leisure', value: 'bowling_alley' },
  ],
  arcade: [{ key: 'leisure', value: 'amusement_arcade' }],
  mystery_rooms: [{ key: 'leisure', value: 'escape_game' }],
  turf: [
    { key: 'leisure', value: 'pitch' },
    { key: 'leisure', value: 'sports_centre' },
  ],
  go_karting: [
    { key: 'sport', value: 'karting' },
    { key: 'leisure', value: 'track' },
  ],
};

// Niche commercial activities that benefit from keyword matching and wider radius when sparse
const NICHE_ACTIVITY_KEYS = new Set(['mystery_rooms', 'turf', 'go_karting', 'arcade']);

const ACTIVITY_KEYWORDS = {
  mystery_rooms: { keyword: 'Mystery Rooms', tag: { key: 'leisure', value: 'escape_game' } },
  turf: { keyword: 'turf', tag: { key: 'leisure', value: 'pitch' } },
  go_karting: { keyword: 'karting', tag: { key: 'sport', value: 'karting' } },
};

const ALLOWED_INTERESTS = Object.keys(INTEREST_OSM_TAGS);
const BUDGET_OPTIONS = ['low', 'medium', 'high'];
const ALLOWED_AVATARS = [
  'fox',
  'cat',
  'panda',
  'owl',
  'astro',
  'robot',
  'ghost',
  'bear',
  'frog',
  'wolf',
];

module.exports = {
  INTEREST_OSM_TAGS,
  NICHE_ACTIVITY_KEYS,
  ACTIVITY_KEYWORDS,
  ALLOWED_INTERESTS,
  BUDGET_OPTIONS,
  ALLOWED_AVATARS,
};

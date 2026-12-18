/**
 * Allowed user interests mapped to OpenStreetMap Overpass tag pairs.
 * Kept as one data object so adding an interest is a single-line change.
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
};

const ALLOWED_INTERESTS = Object.keys(INTEREST_OSM_TAGS);
const BUDGET_OPTIONS = ['low', 'medium', 'high'];

module.exports = {
  INTEREST_OSM_TAGS,
  ALLOWED_INTERESTS,
  BUDGET_OPTIONS,
};

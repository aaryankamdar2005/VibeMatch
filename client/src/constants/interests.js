export const INTEREST_OPTIONS = [
  { key: 'coffee', label: 'Coffee & cafes', icon: 'Coffee' },
  { key: 'food', label: 'Restaurants', icon: 'Utensils' },
  { key: 'street_food', label: 'Street food', icon: 'Sandwich' },
  { key: 'dessert', label: 'Dessert & bakery', icon: 'IceCreamCone' },
  { key: 'nightlife', label: 'Bars & nightlife', icon: 'Wine' },
  { key: 'nature', label: 'Parks & nature', icon: 'Trees' },
  { key: 'art', label: 'Museums & art', icon: 'Palette' },
  { key: 'books', label: 'Books & libraries', icon: 'BookOpen' },
  { key: 'movies', label: 'Movies & cinema', icon: 'Film' },
  { key: 'board_games', label: 'Board games', icon: 'Dices' },
  { key: 'sports', label: 'Sports & bowling', icon: 'Dumbbell' },
  { key: 'arcade', label: 'Arcade', icon: 'Gamepad2' },
  { key: 'mystery_rooms', label: 'Mystery rooms', icon: 'KeyRound' },
  { key: 'turf', label: 'Turf & pitches', icon: 'Trophy' },
  { key: 'go_karting', label: 'Go-karting', icon: 'Flag' },
];

export const PLAN_PRESETS = [
  {
    id: 'mystery_rooms',
    label: 'Mystery rooms',
    summary: 'Escape rooms & puzzle adventures near the middle.',
    interests: ['mystery_rooms'],
  },
  {
    id: 'turf',
    label: 'Turf / cricket',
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
  {
    id: 'movies',
    label: 'Movies',
    summary: 'Cinemas and theatres.',
    interests: ['movies'],
  },
  {
    id: 'dinner',
    label: 'Dinner',
    summary: 'Restaurants and hangout dining.',
    interests: ['food'],
  },
];

export const BUDGET_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const ROUTE_COLORS = [
  'var(--p-1)',
  'var(--p-2)',
  'var(--p-3)',
  'var(--p-4)',
  'var(--p-5)',
  'var(--p-6)',
  'var(--p-7)',
  'var(--p-8)',
];

export function getRouteColor(index) {
  return ROUTE_COLORS[index % ROUTE_COLORS.length];
}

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
];

export const BUDGET_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

// Matches --route-1 through --route-8 in tokens.css for SVG/Leaflet attributes
export const ROUTE_COLORS = [
  '#2459D6',
  '#C8431D',
  '#2E7D32',
  '#7B3FC4',
  '#B85C00',
  '#C2185B',
  '#00789A',
  '#7A4B2A',
];

export function getRouteColor(index) {
  return ROUTE_COLORS[index % ROUTE_COLORS.length];
}

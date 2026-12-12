export const FIELD_SIZE = 16;
export const EVENT_WEEKS = [1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49] as const;
export const DRAW_DAY_OF_WEEK = 2;
/** One-based seeds, in bracket order. */
export const SEED_ORDER = [1, 16, 8, 9, 4, 13, 5, 12, 3, 14, 6, 11, 7, 10, 2, 15] as const;
export const TOURNAMENT_CATALOGUE = [
  { name: 'Copenhagen Open', city: 'Copenhagen', country: 'Denmark' },
  { name: 'Canary Wharf Classic', city: 'London', country: 'England' },
  { name: 'Nile Open', city: 'Cairo', country: 'Egypt' },
  { name: 'Paris Challenge', city: 'Paris', country: 'France' },
  { name: 'Melbourne Open', city: 'Melbourne', country: 'Australia' },
  { name: 'Toronto Classic', city: 'Toronto', country: 'Canada' },
  { name: 'Kuala Lumpur Open', city: 'Kuala Lumpur', country: 'Malaysia' },
  { name: 'New York Challenge', city: 'New York', country: 'United States' },
  { name: 'Mumbai Open', city: 'Mumbai', country: 'India' },
  { name: 'Berlin Classic', city: 'Berlin', country: 'Germany' },
  { name: 'Auckland Open', city: 'Auckland', country: 'New Zealand' },
  { name: 'Madrid Challenge', city: 'Madrid', country: 'Spain' },
  { name: 'Lahore Open', city: 'Lahore', country: 'Pakistan' },
] as const;

export const NPC_SIGNUP_WEIGHTS = { tier: 0.3, prize: 0.2, fee: 0.1, home: 0.1, prestige: 0.2, condition: 0.1 } as const;
export const NPC_SIGNUP_NOISE = 0.25;
export const NPC_SIGNUP_THRESHOLD = 0.5;
export const NPC_SIGNUP_DAILY_CAP = 8;
export const NPC_SIGNUP_MODEL = {
  platinumThreshold: 0.55, challengerThreshold: 0.25,
  tierCenters: { Gold: 0.7, Silver: 0.55, Bronze: 0.4 },
  tierWidths: { Gold: 0.15, Silver: 0.15, Bronze: 0.2 },
  prizeScale: { Platinum: 300000, Gold: 180000, Silver: 100000, Bronze: 60000, Challenger: 20000 },
  feeCashFraction: 0.2, prestigeBaseWeight: 0.7, prestigeRankWeight: 0.3, prestigeMaximum: 10, entrantLimit: 8, hometownBonus: 0.1,
} as const;
/** Reserve a free-event place for the hero when paid events are unaffordable. */
export const FREE_EVENT_ACCESS_BALANCE = 100;
export const PRIZE_WEIGHTS = { champion: 128, finalist: 64, semifinalist: 32, quarterfinalist: 16, roundOf16: 8, roundOf32: 4, firstRound: 2, qualifying: 1 } as const;
export const EVENT_FORMATS = [
  { drawSize: 8, tier: 'Challenger', entryFee: 0, prizePool: 4000, prestige: 2, spacing: 1 },
  { drawSize: 16, tier: 'Bronze', entryFee: 100, prizePool: 12000, prestige: 4, spacing: 1 },
  { drawSize: 32, tier: 'Silver', entryFee: 200, prizePool: 30000, prestige: 6, spacing: 2 },
  { drawSize: 64, tier: 'Gold', entryFee: 400, prizePool: 80000, prestige: 8, spacing: 2 },
  { drawSize: 64, tier: 'Platinum', entryFee: 800, prizePool: 160000, prestige: 10, spacing: 2 },
] as const;
export const EVENT_WEEKS = [1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49] as const;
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

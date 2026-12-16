import type { Placement } from './RankingTypes';

export const RANKING_WINDOW_WEEKS = 52;
export const PLACEMENT_POINTS: Record<Placement, number> = {
  champion: 100, finalist: 60, semifinalist: 36, quarterfinalist: 20, roundOf16: 16, roundOf32: 12, firstRound: 10, qualifying: 5,
};
export const TIER_POINTS_MULTIPLIER = { Challenger: 1, Bronze: 2, Silver: 4, Gold: 8, Platinum: 12 } as const;

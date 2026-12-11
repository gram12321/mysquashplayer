import type { Placement } from './RankingTypes';

export const RANKING_WINDOW_WEEKS = 52;
export const PLACEMENT_POINTS: Record<Placement, number> = {
  champion: 100, finalist: 60, semifinalist: 36, quarterfinalist: 20, firstRound: 10,
};

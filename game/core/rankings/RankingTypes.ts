import type { Player } from '../players/PlayerTypes';

export type Placement = 'champion' | 'finalist' | 'semifinalist' | 'quarterfinalist' | 'roundOf16' | 'roundOf32' | 'firstRound' | 'qualifying';
export interface RankingAward {
  playerId: string;
  points: number;
  absoluteWeek: number;
  tournamentId: string;
  placement: Placement;
}
export interface RankingEntry {
  rank: number;
  player: Player;
  points: number;
  awards: RankingAward[];
}

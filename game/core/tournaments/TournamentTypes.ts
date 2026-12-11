import type { Match } from '../matches/MatchTypes';
import type { RankingAward } from '../rankings/RankingTypes';

export interface Tournament {
  id: string;
  name: string;
  country: string;
  city: string;
  season: number;
  week: number;
  absoluteWeek: number;
  status: 'upcoming' | 'inProgress' | 'completed';
  heroEntered: boolean | null;
  entrants: string[];
  seeds: string[];
  rounds: Match[][];
  awards: RankingAward[];
  championId: string | null;
}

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
  drawSize: 8 | 16 | 32 | 64;
  qualificationCapacity: number;
  tier: 'Challenger' | 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  entryFee: number;
  prizePool: number;
  prestige: number;
  registrationOpenDay: number;
  registrationCloseDay: number;
  startDay: number;
  endDay: number;
  applications: string[];
  directEntrants: string[];
  qualifyingEntrants: string[];
  waitlist: string[];
  qualifyingRounds: Match[][];
  qualificationPaths: string[][];
  admissionRanking: string[];
  roundDays: number[];
  feesPaid: Record<string, number>;
  prizeAwards: Record<string, number>;
  status: 'upcoming' | 'inProgress' | 'completed' | 'cancelled';
  heroEntered: boolean | null;
  entrants: string[];
  seeds: string[];
  rounds: Match[][];
  awards: RankingAward[];
  championId: string | null;
}

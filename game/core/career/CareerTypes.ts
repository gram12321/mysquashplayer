import type { Player } from '../players/PlayerTypes';
import type { Tournament } from '../tournaments/TournamentTypes';
import type { Match } from '../matches/MatchTypes';

export interface FriendlyMatchRecord extends Match {
  absoluteDay: number;
}

export interface CareerNotification {
  id: string;
  type: 'draw' | 'heroMatch' | 'missedEntry' | 'tournamentComplete' | 'admitted' | 'waitlisted' | 'rejected' | 'fee' | 'prize' | 'cancelled';
  absoluteDay: number;
  tournamentId: string;
  matchId: string | null;
  read: boolean;
}

export interface Career {
  players: Player[];
  heroId: string;
  absoluteWeek: number;
  absoluteDay: number;
  season: number;
  week: number;
  dayOfWeek: number;
  randomState: number;
  tournaments: Tournament[];
  friendlyMatches: FriendlyMatchRecord[];
  notifications: CareerNotification[];
}

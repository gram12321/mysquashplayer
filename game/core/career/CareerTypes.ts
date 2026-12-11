import type { Player } from '../players/PlayerTypes';
import type { Tournament } from '../tournaments/TournamentTypes';

export interface Career {
  players: Player[];
  heroId: string;
  absoluteWeek: number;
  season: number;
  week: number;
  randomState: number;
  tournaments: Tournament[];
}

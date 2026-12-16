import type { Career } from '../career/CareerTypes';
import { RANKING_WINDOW_WEEKS } from './RankingConstants';
import type { RankingEntry } from './RankingTypes';

/** Use Unicode code-point ordering rather than platform-specific locale ordering. */
export function getRankings(career: Career): RankingEntry[] {
  const awards = career.tournaments.flatMap(tournament => tournament.awards)
    .filter(award => award.absoluteWeek <= career.absoluteWeek
      && award.absoluteWeek > career.absoluteWeek - RANKING_WINDOW_WEEKS);
  return career.players.map(player => {
    const playerAwards = awards.filter(award => award.playerId === player.id);
    return { player, points: playerAwards.reduce((sum, award) => sum + award.points, 0)
      + (career.absoluteWeek <= RANKING_WINDOW_WEEKS ? player.initialRankingPoints : 0), awards: playerAwards, rank: 0 };
  }).sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    return a.player.id < b.player.id ? -1 : a.player.id > b.player.id ? 1 : 0;
  }).map((entry, index) => ({ ...entry, rank: index + 1 }));
}

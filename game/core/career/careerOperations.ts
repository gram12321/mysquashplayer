import type { HeroInput } from '../players/PlayerTypes';
import { applyMatchCondition, applyTournamentMorale, createPlayers, recoverPlayerForDay } from '../players/playerOperations';
import { createRandom } from '../random';
import { getRankings } from '../rankings/rankingOperations';
import { DRAW_DAY_OF_WEEK } from '../tournaments/TournamentConstants';
import { createDraw, createSeason, playRound } from '../tournaments/tournamentOperations';
import type { Tournament } from '../tournaments/TournamentTypes';
import { DAYS_PER_WEEK, WEEKS_PER_SEASON } from './CareerConstants';
import type { Career, CareerNotification } from './CareerTypes';

export function createCareer(input: HeroInput, seed: number): Career {
  const { players, randomState } = createPlayers(input, seed);
  return { players, randomState, heroId: 'hero', absoluteDay: 1, absoluteWeek: 1, season: 1, week: 1,
    dayOfWeek: 1, tournaments: createSeason(1), notifications: [] };
}

/** The draw day is followed by four consecutive match days. */
export function getTournamentDrawDay(tournament: Tournament): number {
  return (tournament.absoluteWeek - 1) * DAYS_PER_WEEK + DRAW_DAY_OF_WEEK;
}

/** Show the just-completed event on its final day before moving on to the next one. */
export function getNextTournament(career: Career): Tournament | null {
  return career.tournaments.find(tournament => getTournamentDrawDay(tournament) + 4 >= career.absoluteDay) ?? null;
}

export function setTournamentEntry(career: Career, tournamentId: string, enterHero: boolean): Career {
  if (typeof enterHero !== 'boolean') throw new Error('Choose whether to enter the tournament.');
  const tournament = career.tournaments.find(item => item.id === tournamentId);
  if (!tournament || tournament.status !== 'upcoming' || career.absoluteDay >= getTournamentDrawDay(tournament)) {
    throw new Error('Tournament entry is closed.');
  }
  return { ...career, tournaments: career.tournaments.map(item => item.id === tournamentId
    ? { ...item, heroEntered: enterHero } : item) };
}

function notification(type: CareerNotification['type'], day: number, tournamentId: string, matchId: string | null = null): CareerNotification {
  return { id: `${type}:${matchId ?? tournamentId}`, type, absoluteDay: day, tournamentId, matchId, read: false };
}

/** Advance exactly one in-game day, resolving scheduled events in chronological order. */
export function advanceDay(career: Career): Career {
  const absoluteDay = career.absoluteDay + 1;
  const absoluteWeek = Math.floor((absoluteDay - 1) / DAYS_PER_WEEK) + 1;
  const season = Math.floor((absoluteWeek - 1) / WEEKS_PER_SEASON) + 1;
  const week = ((absoluteWeek - 1) % WEEKS_PER_SEASON) + 1;
  const dayOfWeek = ((absoluteDay - 1) % DAYS_PER_WEEK) + 1;
  const newSeason = season !== career.season;
  let next: Career = { ...career, absoluteDay, absoluteWeek, season, week, dayOfWeek,
    players: career.players.map(player => { const recovered = recoverPlayerForDay(player); return newSeason ? { ...recovered, age: recovered.age + 1 } : recovered; }),
    tournaments: newSeason ? [...career.tournaments, ...createSeason(season)] : career.tournaments };
  const scheduled = next.tournaments.find(tournament => {
    const offset = absoluteDay - getTournamentDrawDay(tournament);
    return offset >= 0 && offset <= 4;
  });
  if (!scheduled) return next;

  const random = createRandom(next.randomState);
  let tournament: Tournament;
  const messages: CareerNotification[] = [];
  const offset = absoluteDay - getTournamentDrawDay(scheduled);
  if (offset === 0) {
    const entered = scheduled.heroEntered === true;
    tournament = createDraw(scheduled, next.players, getRankings(next).map(entry => entry.player.id), next.heroId, entered, random);
    messages.push(notification('draw', absoluteDay, tournament.id));
    if (scheduled.heroEntered === null) messages.push(notification('missedEntry', absoluteDay, tournament.id));
  } else {
    const roundResult = playRound(scheduled, next.players, random);
    tournament = roundResult.tournament;
    const matches = tournament.rounds[offset - 1];
    next = { ...next, players: roundResult.players.map(player => {
      const match = matches.find(item => item.player1Id === player.id || item.player2Id === player.id);
      return match ? applyMatchCondition(player, match.winnerId === player.id) : player;
    }) };
    if (tournament.status === 'completed') {
      next = { ...next, players: next.players.map(player => {
        const award = tournament.awards.find(item => item.playerId === player.id);
        return award ? applyTournamentMorale(player, tournament.seeds.indexOf(player.id) + 1, award.placement) : player;
      }) };
    }
    const heroMatch = tournament.rounds[offset - 1].find(match => match.player1Id === next.heroId || match.player2Id === next.heroId);
    if (heroMatch) messages.push(notification('heroMatch', absoluteDay, tournament.id, heroMatch.id));
    if (tournament.status === 'completed') messages.push(notification('tournamentComplete', absoluteDay, tournament.id));
  }
  next = { ...next, randomState: random.getState(), notifications: [...next.notifications, ...messages],
    tournaments: next.tournaments.map(item => item.id === tournament.id ? tournament : item) };
  return next;
}

export function markNotificationRead(career: Career, id: string): Career {
  if (!career.notifications.some(item => item.id === id)) throw new Error('Notification not found.');
  return { ...career, notifications: career.notifications.map(item => item.id === id ? { ...item, read: true } : item) };
}

export function markAllNotificationsRead(career: Career): Career {
  return { ...career, notifications: career.notifications.map(item => ({ ...item, read: true })) };
}

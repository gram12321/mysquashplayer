import type { HeroInput } from '../players/PlayerTypes';
import { createPlayers } from '../players/playerOperations';
import { createRandom } from '../random';
import { getRankings } from '../rankings/rankingOperations';
import { createDraw, createSeason, playRound } from '../tournaments/tournamentOperations';
import type { Tournament } from '../tournaments/TournamentTypes';
import { WEEKS_PER_SEASON } from './CareerConstants';
import type { Career } from './CareerTypes';

export function createCareer(input: HeroInput, seed: number): Career {
  const { players, randomState } = createPlayers(input, seed);
  return { players, randomState, heroId: 'hero', absoluteWeek: 1, season: 1, week: 1, tournaments: createSeason(1) };
}

export function getCurrentTournament(career: Career): Tournament {
  const current = career.tournaments.find(tournament => tournament.absoluteWeek === career.absoluteWeek);
  if (!current) throw new Error('No tournament is scheduled for the current week.');
  return current;
}

function replaceTournament(career: Career, tournament: Tournament, randomState: number): Career {
  return { ...career, randomState, tournaments: career.tournaments.map(item => item.id === tournament.id ? tournament : item) };
}

export function startTournament(career: Career, enterHero: boolean): Career {
  if (typeof enterHero !== 'boolean') throw new Error('Choose whether to enter the tournament.');
  const random = createRandom(career.randomState);
  const tournament = createDraw(getCurrentTournament(career), career.players, getRankings(career).map(entry => entry.player.id),
    career.heroId, enterHero, random);
  return replaceTournament(career, tournament, random.getState());
}

export function simulateNextRound(career: Career): Career {
  const random = createRandom(career.randomState);
  const tournament = playRound(getCurrentTournament(career), career.players, random);
  return replaceTournament(career, tournament, random.getState());
}

export function simulateTournament(career: Career): Career {
  let next = career;
  const tournament = getCurrentTournament(next);
  if (tournament.status !== 'inProgress' || tournament.heroEntered !== false) {
    throw new Error('Full tournament simulation is available only when the hero has skipped the event.');
  }
  while (getCurrentTournament(next).status === 'inProgress') next = simulateNextRound(next);
  return next;
}

export function advanceToNextEvent(career: Career): Career {
  if (getCurrentTournament(career).status !== 'completed') throw new Error('Complete the current tournament first.');
  const next = career.tournaments.find(tournament => tournament.absoluteWeek > career.absoluteWeek);
  if (next) return { ...career, absoluteWeek: next.absoluteWeek, season: next.season, week: next.week };
  const season = career.season + 1;
  const tournaments = [...career.tournaments, ...createSeason(season)];
  return { ...career, players: career.players.map(player => ({ ...player, age: player.age + 1 })), tournaments,
    season, week: 1, absoluteWeek: (season - 1) * WEEKS_PER_SEASON + 1 };
}

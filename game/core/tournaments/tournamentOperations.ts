import type { Player } from '../players/PlayerTypes';
import { simulateMatch } from '../matches/matchSimulation';
import type { Match } from '../matches/MatchTypes';
import { PLACEMENT_POINTS } from '../rankings/RankingConstants';
import type { Placement, RankingAward } from '../rankings/RankingTypes';
import { randomInteger } from '../random';
import type { RandomStream } from '../random';
import { WEEKS_PER_SEASON } from '../career/CareerConstants';
import { EVENT_WEEKS, FIELD_SIZE, SEED_ORDER, TOURNAMENT_CATALOGUE } from './TournamentConstants';
import type { Tournament } from './TournamentTypes';

export function createSeason(season: number): Tournament[] {
  return EVENT_WEEKS.map((week, index) => ({
    ...TOURNAMENT_CATALOGUE[index], id: `season-${season}-event-${index + 1}`,
    season, week, absoluteWeek: (season - 1) * WEEKS_PER_SEASON + week,
    status: 'upcoming', heroEntered: null, entrants: [], seeds: [], rounds: [], awards: [], championId: null,
  }));
}

export function createDraw(tournament: Tournament, players: Player[], rankedPlayerIds: string[],
  heroId: string, enterHero: boolean, random: RandomStream): Tournament {
  if (tournament.status !== 'upcoming') throw new Error('This tournament has already started.');
  const pool = players.filter(player => player.id !== heroId);
  if (pool.length < (enterHero ? FIELD_SIZE - 1 : FIELD_SIZE) || !players.some(player => player.id === heroId)) {
    throw new Error('There are not enough players to start the tournament.');
  }
  // Shuffle once, then take the required number; player IDs stay unique even when names repeat.
  for (let index = pool.length - 1; index > 0; index--) {
    const other = randomInteger(random, 0, index);
    [pool[index], pool[other]] = [pool[other], pool[index]];
  }
  const entrants = pool.slice(0, enterHero ? FIELD_SIZE - 1 : FIELD_SIZE).map(player => player.id);
  if (enterHero) entrants.push(heroId);
  const chosen = new Set(entrants);
  const seeds = rankedPlayerIds.filter(id => chosen.has(id));
  if (seeds.length !== FIELD_SIZE || new Set(seeds).size !== FIELD_SIZE) throw new Error('Unable to seed the tournament.');
  const rounds: Match[][] = [8, 4, 2, 1].map((count, roundIndex) => Array.from({ length: count }, (_, matchIndex) => ({
    id: `${tournament.id}-r${roundIndex + 1}-m${matchIndex + 1}`, round: roundIndex + 1,
    player1Id: roundIndex === 0 ? seeds[SEED_ORDER[matchIndex * 2] - 1] : null,
    player2Id: roundIndex === 0 ? seeds[SEED_ORDER[matchIndex * 2 + 1] - 1] : null,
    winnerId: null, endEnergy: null, games: [],
  })));
  return { ...tournament, status: 'inProgress', heroEntered: enterHero, entrants, seeds, rounds };
}

function awardFor(tournament: Tournament, playerId: string, placement: Placement): RankingAward {
  return { playerId, placement, points: PLACEMENT_POINTS[placement], tournamentId: tournament.id, absoluteWeek: tournament.absoluteWeek };
}

export function playRound(tournament: Tournament, players: Player[], random: RandomStream): { tournament: Tournament; players: Player[] } {
  if (tournament.status !== 'inProgress') throw new Error('Tournament is not in progress.');
  const rounds = tournament.rounds.map(round => round.map(match => ({ ...match, games: match.games.map(game => ({ ...game, points: [...game.points] })) })));
  const roundIndex = rounds.findIndex(round => round.some(match => match.winnerId === null));
  if (roundIndex < 0) throw new Error('Tournament has no remaining matches.');
  const round = rounds[roundIndex];
  const updatedPlayers = new Map<string, Player>();
  if (round.some(match => match.winnerId !== null || !match.player1Id || !match.player2Id)) {
    throw new Error('The next round is not ready to simulate.');
  }
  for (let index = 0; index < round.length; index++) {
    const match = round[index];
    const player1 = players.find(player => player.id === match.player1Id);
    const player2 = players.find(player => player.id === match.player2Id);
    if (!player1 || !player2) throw new Error('Tournament references an unknown player.');
    const result = simulateMatch(player1, player2, random);
    updatedPlayers.set(player1.id, result.player1);
    updatedPlayers.set(player2.id, result.player2);
    match.winnerId = result.winnerId;
    match.endEnergy = result.endEnergy;
    match.games = result.games;
    if (roundIndex < rounds.length - 1) {
      const next = rounds[roundIndex + 1][Math.floor(index / 2)];
      if (index % 2 === 0) {
        if (next.player1Id !== null) throw new Error('Bracket slot already filled.');
        next.player1Id = result.winnerId;
      } else {
        if (next.player2Id !== null) throw new Error('Bracket slot already filled.');
        next.player2Id = result.winnerId;
      }
    }
  }
  const nextPlayers = players.map(player => updatedPlayers.get(player.id) ?? player);
  if (roundIndex !== rounds.length - 1) return { tournament: { ...tournament, rounds }, players: nextPlayers };
  if (tournament.awards.length !== 0 || tournament.championId !== null) throw new Error('Tournament was already awarded.');
  const placements: Placement[] = ['firstRound', 'quarterfinalist', 'semifinalist', 'finalist'];
  const awards: RankingAward[] = [];
  rounds.forEach((matches, index) => matches.forEach(match => {
    if (!match.winnerId || !match.player1Id || !match.player2Id) throw new Error('Incomplete tournament result.');
    const loserId = match.winnerId === match.player1Id ? match.player2Id : match.player1Id;
    awards.push(awardFor(tournament, loserId, placements[index]));
  }));
  const championId = rounds[3][0].winnerId;
  if (!championId) throw new Error('Tournament has no champion.');
  awards.push(awardFor(tournament, championId, 'champion'));
  return { tournament: { ...tournament, rounds, status: 'completed', championId, awards }, players: nextPlayers };
}

import type { Player } from '../players/PlayerTypes';
import { simulateMatch } from '../matches/matchSimulation';
import type { Match } from '../matches/MatchTypes';
import { PLACEMENT_POINTS, TIER_POINTS_MULTIPLIER } from '../rankings/RankingConstants';
import type { Placement, RankingAward } from '../rankings/RankingTypes';
import type { RandomStream } from '../random';
import { WEEKS_PER_SEASON } from '../career/CareerConstants';
import { EVENT_FORMATS, EVENT_WEEKS, FREE_EVENT_ACCESS_BALANCE, TOURNAMENT_CATALOGUE } from './TournamentConstants';
import type { Tournament } from './TournamentTypes';
import { createQualificationDraw, knockoutSeedOrder, planQualification } from './qualificationOperations';
import { applyMatchCondition } from '../players/playerOperations';

export function hasFreeEventAccess(player: Player, tournament: Tournament): boolean {
  return player.isHero && player.balance < FREE_EVENT_ACCESS_BALANCE && tournament.entryFee === 0;
}

/** Ranking reward for winning this event, available before admission. */
export function getTournamentChampionPoints(tournament: Tournament): number {
  return PLACEMENT_POINTS.champion * TIER_POINTS_MULTIPLIER[tournament.tier];
}

/** Close registration, rank applications and collect accepted players' fees atomically. */
export function admitTournament(tournament: Tournament, players: Player[], ranking: readonly string[], random: RandomStream): { tournament: Tournament; players: Player[] } {
  if (tournament.status !== 'upcoming') throw new Error('Registration already closed.');
  const applicants = new Set(tournament.applications);
  const eligible = ranking.filter(id => applicants.has(id) && (players.find(player => player.id === id)?.balance ?? -1) >= tournament.entryFee);
  const capacity = tournament.drawSize + tournament.qualificationCapacity;
  let accepted = eligible.slice(0, capacity);
  // A broke hero can always access a free event; rank still determines the other places.
  const hero = players.find(player => player.isHero);
  if (hero && hasFreeEventAccess(hero, tournament) && eligible.includes(hero.id) && !accepted.includes(hero.id)) {
    accepted = eligible.filter(id => id === hero.id || accepted.slice(0, capacity - 1).includes(id));
  }
  const waitlist = eligible.filter(id => !accepted.includes(id));
  if (accepted.length < 2) return { tournament: { ...tournament, status: 'cancelled', admissionRanking: [...ranking], waitlist }, players };
  const plan = planQualification(accepted, tournament.drawSize);
  const qualificationDraw = createQualificationDraw(plan, ranking, random);
  const feesPaid = Object.fromEntries(accepted.map(id => [id, tournament.entryFee]));
  return {
    tournament: { ...tournament, status: 'inProgress', admissionRanking: [...ranking], entrants: accepted,
      directEntrants: plan.directEntrants, qualifyingEntrants: plan.paths.flatMap(path => path.entrants),
      qualificationDraw, qualificationPaths: qualificationDraw.map(path => path.filter((id): id is string => id !== null)), feesPaid, waitlist },
    players: players.map(player => accepted.includes(player.id) ? { ...player, balance: player.balance - tournament.entryFee } : player),
  };
}

/** Simulate one round in each qualification path, with highest-ranked byes. */
export function playQualificationRound(tournament: Tournament, players: Player[], random: RandomStream): { tournament: Tournament; players: Player[] } {
  const updated = new Map(players.map(player => [player.id, player]));
  const matches: Match[] = [];
  const paths = tournament.qualificationPaths.map((path, pathIndex) => {
    if (path.length <= 1) return path;
    const slots = tournament.qualifyingRounds.length === 0 ? tournament.qualificationDraw[pathIndex] : path;
    const winners: string[] = [];
    let matchNumber = 0;
    for (let i = 0; i < slots.length; i += 2) {
      const id1 = slots[i]; const id2 = slots[i + 1];
      if (!id1 || !id2) { if (id1 || id2) winners.push((id1 ?? id2)!); continue; }
      matchNumber++;
      const player1 = updated.get(id1); const player2 = updated.get(id2);
      if (!player1 || !player2) throw new Error('Unknown qualifying player.');
      const result = simulateMatch(player1, player2, random, tournament.country);
      updated.set(id1, applyMatchCondition(result.player1, result.winnerId === id1));
      updated.set(id2, applyMatchCondition(result.player2, result.winnerId === id2));
      matches.push({ id: `${tournament.id}-q${tournament.qualifyingRounds.length + 1}-p${pathIndex + 1}-m${matchNumber}`,
        round: tournament.qualifyingRounds.length + 1, player1Id: id1, player2Id: id2,
        winnerId: result.winnerId, endEnergy: result.endEnergy, games: result.games });
      winners.push(result.winnerId);
    }
    return winners;
  });
  return { tournament: { ...tournament, qualificationPaths: paths,
    qualifyingRounds: matches.length ? [...tournament.qualifyingRounds, matches] : tournament.qualifyingRounds },
    players: players.map(player => updated.get(player.id) ?? player) };
}

/** Initialize a seeded main bracket; automatic advances represent byes, not matches. */
export function createMainDraw(tournament: Tournament, random: RandomStream): Tournament {
  if (tournament.rounds.length) {
    if (tournament.qualificationPaths.some(path => path.length !== 1)) throw new Error('Qualifying is not complete.');
    const replacements = new Map<string, string>();
    tournament.qualificationPaths.forEach((path, index) => {
      const representative = tournament.admissionRanking.find(id => tournament.qualificationDraw[index]?.includes(id));
      if (representative && path[0]) replacements.set(representative, path[0]);
    });
    const rounds: Match[][] = tournament.rounds.map(round => round.map(match => ({ ...match, player1Id: match.player1Id ? replacements.get(match.player1Id) ?? match.player1Id : null, player2Id: match.player2Id ? replacements.get(match.player2Id) ?? match.player2Id : null, winnerId: null })));
    rounds.slice(1).forEach(round => round.forEach(match => { match.player1Id = null; match.player2Id = null; }));
    rounds[0].forEach((match, index) => { if (!!match.player1Id !== !!match.player2Id) { match.winnerId = match.player1Id ?? match.player2Id; const next = rounds[1]?.[Math.floor(index / 2)]; if (next) { if (index % 2 === 0) next.player1Id = match.winnerId; else next.player2Id = match.winnerId; } } });
    return { ...tournament, seeds: tournament.seeds.map(id => replacements.get(id) ?? id), rounds };
  }
  const representatives = tournament.qualificationPaths.map((path, index) => tournament.admissionRanking.find(id => tournament.qualificationDraw[index]?.includes(id)) ?? path[0]).filter((id): id is string => !!id);
  const selected = new Set([...tournament.directEntrants, ...representatives]);
  const seeds = tournament.admissionRanking.filter(id => selected.has(id));
  if (seeds.length < 2) throw new Error('Insufficient main draw entrants.');
  const size = 2 ** Math.ceil(Math.log2(seeds.length));
  const order = knockoutSeedOrder(size);
  // Draw equivalent seed bands into their protected bracket positions.
  for (let boundary = 2; boundary < size; boundary *= 2) {
    const first = boundary + 1;
    const last = boundary * 2;
    const positions = order.map((seed, index) => ({ seed, index }))
      .filter(({ seed }) => seed >= first && seed <= last && seed <= seeds.length).map(({ index }) => index);
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(random.next() * (i + 1));
      [order[positions[i]], order[positions[j]]] = [order[positions[j]], order[positions[i]]];
    }
  }
  const rounds: Match[][] = Array.from({ length: Math.log2(size) }, (_, round) =>
    Array.from({ length: size / 2 ** (round + 1) }, (_, index) => ({
      id: `${tournament.id}-r${round + 1}-m${index + 1}`, round: round + 1,
      player1Id: round === 0 ? seeds[order[index * 2] - 1] ?? null : null,
      player2Id: round === 0 ? seeds[order[index * 2 + 1] - 1] ?? null : null,
      winnerId: null, endEnergy: null, games: [],
    })));
  rounds[0].forEach((match, index) => {
    if (!!match.player1Id === !!match.player2Id) return;
    match.winnerId = match.player1Id ?? match.player2Id;
    const next = rounds[1]?.[Math.floor(index / 2)];
    if (next) { if (index % 2 === 0) next.player1Id = match.winnerId; else next.player2Id = match.winnerId; }
  });
  return { ...tournament, seeds, rounds };
}

export function createSeason(season: number): Tournament[] {
  return EVENT_WEEKS.flatMap((week, index) => [0, 1].map(variant => {
    const format = EVENT_FORMATS[(index + variant) % EVENT_FORMATS.length];
    const baseDay = ((season - 1) * WEEKS_PER_SEASON + week - 1) * 7;
    const startDay = baseDay + 5;
    const roundDays = Array.from({ length: Math.log2(format.drawSize) }, (_, round) => startDay + round * format.spacing);
    return {
    ...TOURNAMENT_CATALOGUE[(index + variant * 5) % TOURNAMENT_CATALOGUE.length], id: `season-${season}-event-${index + 1}-${variant + 1}`,
    season, week, absoluteWeek: (season - 1) * WEEKS_PER_SEASON + week,
    drawSize: format.drawSize, qualificationCapacity: format.drawSize, tier: format.tier,
    entryFee: format.entryFee, prizePool: format.prizePool, prestige: format.prestige,
    registrationOpenDay: Math.max((season - 1) * WEEKS_PER_SEASON * 7 + 1, baseDay - 19), registrationCloseDay: baseDay + 2,
    startDay, endDay: roundDays[roundDays.length - 1],
    applications: [], applicationDays: {}, directEntrants: [], qualifyingEntrants: [], waitlist: [], qualifyingRounds: [], qualificationDraw: [], qualificationPaths: [], admissionRanking: [], roundDays, feesPaid: {}, prizeAwards: {},
    status: 'upcoming', heroEntered: null, entrants: [], seeds: [], rounds: [], awards: [], championId: null,
  };
  }));
}

function awardFor(tournament: Tournament, playerId: string, placement: Placement): RankingAward {
  return { playerId, placement, points: PLACEMENT_POINTS[placement] * TIER_POINTS_MULTIPLIER[tournament.tier], tournamentId: tournament.id, absoluteWeek: tournament.absoluteWeek };
}

export function playRound(tournament: Tournament, players: Player[], random: RandomStream): { tournament: Tournament; players: Player[] } {
  if (tournament.status !== 'inProgress') throw new Error('Tournament is not in progress.');
  const rounds = tournament.rounds.map(round => round.map(match => ({ ...match, games: match.games.map(game => ({ ...game, points: [...game.points] })) })));
  const roundIndex = rounds.findIndex(round => round.some(match => match.winnerId === null));
  if (roundIndex < 0) throw new Error('Tournament has no remaining matches.');
  const round = rounds[roundIndex];
  const updatedPlayers = new Map<string, Player>();
  if (round.some(match => match.winnerId === null && (!match.player1Id || !match.player2Id))) {
    throw new Error('The next round is not ready to simulate.');
  }
  for (let index = 0; index < round.length; index++) {
    const match = round[index];
    if (match.winnerId !== null) continue; // bye already advanced
    const player1 = players.find(player => player.id === match.player1Id);
    const player2 = players.find(player => player.id === match.player2Id);
    if (!player1 || !player2) throw new Error('Tournament references an unknown player.');
    const result = simulateMatch(player1, player2, random, tournament.country);
    updatedPlayers.set(player1.id, applyMatchCondition(result.player1, result.winnerId === player1.id));
    updatedPlayers.set(player2.id, applyMatchCondition(result.player2, result.winnerId === player2.id));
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
  const awards: RankingAward[] = [];
  rounds.forEach((matches, index) => matches.forEach(match => {
    if (!match.winnerId) throw new Error('Incomplete tournament result.');
    if (!match.player1Id || !match.player2Id) return; // bye
    const loserId = match.winnerId === match.player1Id ? match.player2Id : match.player1Id;
    const remaining = rounds.length - index;
    const placement: Placement = remaining === 1 ? 'finalist' : remaining === 2 ? 'semifinalist'
      : remaining === 3 ? 'quarterfinalist' : remaining === 4 ? 'roundOf16' : remaining === 5 ? 'roundOf32' : 'firstRound';
    awards.push(awardFor(tournament, loserId, placement));
  }));
  const championId = rounds[rounds.length - 1][0].winnerId;
  if (!championId) throw new Error('Tournament has no champion.');
  awards.push(awardFor(tournament, championId, 'champion'));
  for (const id of tournament.qualifyingEntrants) {
    if (!tournament.seeds.includes(id)) awards.push(awardFor(tournament, id, 'qualifying'));
  }
  return { tournament: { ...tournament, rounds, status: 'completed', championId, awards }, players: nextPlayers };
}

import {
  COUNTRIES, PLAYER_HOMETOWNS, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN,
  HERO_SKILL_TOTAL, NPC_AGE_MAX, NPC_AGE_MIN, NPC_COUNT, NPC_SKILL_MAX, NPC_SKILL_MIN, CONDITION,
} from '../players/PlayerConstants';
import { GAMES_TO_WIN, POINTS_TO_WIN_GAME } from '../matches/MatchConstants';
import { TIER_PLACEMENT_POINTS } from '../rankings/RankingConstants';
import type { Placement } from '../rankings/RankingTypes';
import { createSeason } from '../tournaments/tournamentOperations';
import { knockoutSeedOrder, mainDrawCapacity, planQualification } from '../tournaments/qualificationOperations';
import { PRIZE_WEIGHTS } from '../tournaments/TournamentConstants';
import { DAYS_PER_WEEK, WEEKS_PER_SEASON } from './CareerConstants';
import type { Career } from './CareerTypes';

function assert(condition: unknown): asserts condition {
  if (!condition) throw new Error('The saved career is invalid or incompatible.');
}
function record(value: unknown): asserts value is Record<string, unknown> {
  assert(typeof value === 'object' && value !== null && !Array.isArray(value));
}
function whole(value: unknown, min: number, max: number): asserts value is number {
  assert(typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max);
}
function rating(value: unknown, min: number, max: number): asserts value is number {
  assert(typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    && Math.abs(Math.round(value * 100) - value * 100) < 1e-8);
}
function text(value: unknown): asserts value is string {
  assert(typeof value === 'string' && value.trim().length > 0 && value.length <= 100);
}
function array(value: unknown): asserts value is unknown[] { assert(Array.isArray(value)); }
function playerId(value: unknown, ids: Set<string>): asserts value is string {
  text(value); assert(ids.has(value));
}

/** Validate the entire current persisted shape and its cross-domain relationships. */
export function validateCareer(value: unknown): Career {
  record(value);
  whole(value.season, 1, 100000);
  whole(value.week, 1, WEEKS_PER_SEASON);
  whole(value.dayOfWeek, 1, DAYS_PER_WEEK);
  whole(value.absoluteWeek, 1, Number.MAX_SAFE_INTEGER);
  whole(value.absoluteDay, 1, Number.MAX_SAFE_INTEGER);
  const careerDay = value.absoluteDay;
  assert(value.absoluteWeek === (value.season - 1) * WEEKS_PER_SEASON + value.week);
  assert(value.absoluteDay === (value.absoluteWeek - 1) * DAYS_PER_WEEK + value.dayOfWeek);
  whole(value.randomState, 1, 0xffffffff);
  text(value.heroId);
  array(value.players); assert(value.players.length === NPC_COUNT + 1);
  const ids = new Set<string>();
  let heroes = 0;
  for (const player of value.players) {
    record(player); text(player.id); assert(!ids.has(player.id)); ids.add(player.id);
    text(player.name); assert(player.name.length <= 60);
    assert(typeof player.country === 'string' && (COUNTRIES as readonly string[]).includes(player.country));
    assert(typeof player.hometown === 'string' && PLAYER_HOMETOWNS[player.country as keyof typeof PLAYER_HOMETOWNS].includes(player.hometown));
    assert(typeof player.isHero === 'boolean');
    whole(player.balance, 0, Number.MAX_SAFE_INTEGER);
    whole(player.initialRankingPoints, 1, 100);
    if (player.isHero) { heroes++; assert(player.id === value.heroId); }
    const ageMin = player.isHero ? HERO_AGE_MIN : NPC_AGE_MIN;
    const ageMax = player.isHero ? HERO_AGE_MAX : NPC_AGE_MAX;
    whole(player.age, ageMin + value.season - 1, ageMax + value.season - 1);
    record(player.skills);
    record(player.condition);
    for (const value of [player.condition.energy, player.condition.form, player.condition.matchForm, player.condition.morale]) {
      assert(typeof value === 'number' && Number.isFinite(value) && value >= CONDITION.min && value <= CONDITION.max);
    }
    const skillMin = player.isHero ? HERO_SKILL_MIN : NPC_SKILL_MIN;
    const skillMax = player.isHero ? HERO_SKILL_MAX : NPC_SKILL_MAX;
    rating(player.skills.technical, skillMin, skillMax);
    rating(player.skills.physical, skillMin, skillMax);
    rating(player.skills.mental, skillMin, skillMax);
    if (player.isHero) assert(Math.abs(player.skills.technical + player.skills.physical + player.skills.mental - HERO_SKILL_TOTAL) < 1e-8);
  }
  assert(heroes === 1 && ids.has(value.heroId));
  array(value.tournaments);
  array(value.notifications);
  const templates = Array.from({ length: value.season }, (_, i) => createSeason(i + 1)).flat();
  assert(value.tournaments.length === templates.length);
  const tournamentIds = new Set<string>();
  const matchIds = new Set<string>();
  const notificationDays = new Map<string, number>();
  for (let index = 0; index < templates.length; index++) {
    const tournament = value.tournaments[index]; record(tournament);
    const template = templates[index];
    for (const key of ['id', 'name', 'country', 'city', 'season', 'week', 'absoluteWeek', 'drawSize', 'qualificationCapacity', 'tier', 'entryFee', 'prizePool', 'prestige', 'registrationOpenDay', 'registrationCloseDay', 'startDay', 'endDay'] as const) {
      assert(tournament[key] === template[key]);
    }
    tournamentIds.add(template.id);
    for (const type of ['missedEntry', 'admitted', 'waitlisted', 'fee', 'cancelled']) notificationDays.set(`${type}:${template.id}`, template.registrationCloseDay);
    notificationDays.set(`draw:${template.id}`, template.startDay);
    assert(['upcoming', 'inProgress', 'completed', 'cancelled'].includes(tournament.status as string));
    assert(tournament.heroEntered === null || typeof tournament.heroEntered === 'boolean');
    const readIds = (field: unknown): string[] => {
      array(field); const result: string[] = [];
      for (const id of field) { playerId(id, ids); assert(!result.includes(id)); result.push(id); }
      return result;
    };
    const applications = readIds(tournament.applications);
    assert(tournament.applicationDays && typeof tournament.applicationDays === 'object' && !Array.isArray(tournament.applicationDays));
    const applicationDays = tournament.applicationDays as Record<string, number>;
    for (const id of applications) assert(Number.isInteger(applicationDays[id]) && applicationDays[id] >= template.registrationOpenDay && applicationDays[id] <= template.registrationCloseDay);
    assert(Object.keys(applicationDays).every(id => applications.includes(id)));
    const entrants = readIds(tournament.entrants);
    const direct = readIds(tournament.directEntrants);
    const qualifying = readIds(tournament.qualifyingEntrants);
    const seeds = readIds(tournament.seeds);
    const waitlist = readIds(tournament.waitlist);
    const ranking = readIds(tournament.admissionRanking);
    assert(entrants.length <= mainDrawCapacity(template.drawSize) + template.qualificationCapacity);
    assert(entrants.every(id => applications.includes(id)) && waitlist.every(id => applications.includes(id) && !entrants.includes(id)));
    assert(direct.every(id => entrants.includes(id)) && qualifying.every(id => entrants.includes(id) && !direct.includes(id)));
    assert(seeds.every(id => entrants.includes(id)) && seeds.length <= mainDrawCapacity(template.drawSize));
    assert(applications.includes(value.heroId as string) === (tournament.heroEntered === true));
    array(tournament.roundDays);
    assert(tournament.roundDays.length === template.roundDays.length && tournament.roundDays.every((day, i) => day === template.roundDays[i]));
    array(tournament.qualificationPaths);
    const qualificationPaths = tournament.qualificationPaths;
    array(tournament.qualificationDraw);
    const qualificationDraw = tournament.qualificationDraw;
    const surviving = new Set<string>();
    for (const path of tournament.qualificationPaths) for (const id of readIds(path)) {
      assert(qualifying.includes(id) && !surviving.has(id)); surviving.add(id);
    }
    for (const field of [tournament.feesPaid, tournament.prizeAwards]) {
      record(field);
      for (const [id, amount] of Object.entries(field)) { playerId(id, ids); assert(entrants.includes(id)); whole(amount, 0, Number.MAX_SAFE_INTEGER); }
    }
    record(tournament.feesPaid); record(tournament.prizeAwards);
    const feesPaid = tournament.feesPaid;
    if (tournament.status === 'inProgress' || tournament.status === 'completed') {
      assert(entrants.length >= 2 && ranking.length === ids.size);
      assert(Object.keys(feesPaid).length === entrants.length
        && entrants.every(id => feesPaid[id] === template.entryFee));
      assert(direct.length + qualifying.length === entrants.length);
    } else assert(Object.keys(tournament.feesPaid).length === 0);
    if (tournament.status !== 'completed') assert(Object.keys(tournament.prizeAwards).length === 0);
    const validateRounds = (field: unknown, qualifyingStage: boolean): void => {
      array(field);
      for (const [roundIndex, round] of field.entries()) {
        array(round);
        for (const match of round) {
          record(match); text(match.id); assert(!matchIds.has(match.id)); matchIds.add(match.id);
          whole(match.round, 1, 32);
          assert(match.round === roundIndex + 1);
          const matchDay = qualifyingStage ? template.registrationCloseDay + match.round : template.roundDays[match.round - 1];
          assert(typeof matchDay === 'number'); notificationDays.set(`heroMatch:${match.id}`, matchDay);
          for (const id of [match.player1Id, match.player2Id]) if (id !== null) { playerId(id, ids); assert(entrants.includes(id)); }
          assert(match.player1Id === null || match.player1Id !== match.player2Id);
          array(match.games);
          if (match.winnerId === null) { assert(!qualifyingStage && match.games.length === 0 && match.endEnergy === null); continue; }
          playerId(match.winnerId, ids);
          assert(match.winnerId === match.player1Id || match.winnerId === match.player2Id);
          if (match.player1Id === null || match.player2Id === null) { assert(match.games.length === 0 && match.endEnergy === null); continue; }
          assert(matchDay <= careerDay);
          record(match.endEnergy);
          for (const energy of [match.endEnergy.player1, match.endEnergy.player2]) assert(typeof energy === 'number' && Number.isFinite(energy) && energy >= 0 && energy <= 1);
          assert(match.games.length >= GAMES_TO_WIN && match.games.length <= 2 * GAMES_TO_WIN - 1);
          let wins1 = 0; let wins2 = 0;
          for (const game of match.games) {
            record(game); whole(game.player1, 0, Number.MAX_SAFE_INTEGER); whole(game.player2, 0, Number.MAX_SAFE_INTEGER); array(game.points);
            let score1 = 0; let score2 = 0;
            for (const point of game.points) {
              assert(Math.max(score1, score2) < POINTS_TO_WIN_GAME || Math.abs(score1 - score2) < 2);
              assert(point === 1 || point === 2); if (point === 1) score1++; else score2++;
            }
            assert(score1 === game.player1 && score2 === game.player2 && Math.max(score1, score2) >= POINTS_TO_WIN_GAME && Math.abs(score1 - score2) >= 2);
            assert(wins1 < GAMES_TO_WIN && wins2 < GAMES_TO_WIN);
            if (score1 > score2) wins1++; else wins2++;
          }
          assert((wins1 === GAMES_TO_WIN && match.winnerId === match.player1Id) || (wins2 === GAMES_TO_WIN && match.winnerId === match.player2Id));
        }
      }
    };
    validateRounds(tournament.qualifyingRounds, true); validateRounds(tournament.rounds, false);
    if (tournament.status === 'inProgress' || tournament.status === 'completed') {
      const plan = planQualification(entrants, mainDrawCapacity(template.drawSize), 4);
      const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i]);
      assert(sameIds(direct, plan.directEntrants));
      assert(sameIds(qualifying, plan.paths.flatMap(path => path.entrants)));
      assert(qualificationDraw.length === plan.paths.length);
      const drawn = new Set<string>();
      const initialSlots = qualificationDraw.map(rawPath => {
        array(rawPath);
        assert(rawPath.length >= 2 && (rawPath.length & (rawPath.length - 1)) === 0);
        const path = rawPath.map(id => {
          if (id === null) return null;
          playerId(id, ids); assert(qualifying.includes(id) && !drawn.has(id)); drawn.add(id); return id;
        });
        const ranked = path.filter((id): id is string => id !== null).sort((a, b) => ranking.indexOf(a) - ranking.indexOf(b));
        assert(ranked.length >= 2 && 2 ** Math.ceil(Math.log2(ranked.length)) === path.length);
        const order = knockoutSeedOrder(path.length);
        const band = (seed: number) => seed <= 2 ? seed : 2 ** Math.floor(Math.log2(seed - 1)) + 1;
        assert(path.every((id, index) => {
          const expected = order[index];
          if (expected > ranked.length) return id === null;
          if (id === null) return false;
          const actual = ranked.indexOf(id) + 1;
          return actual > 0 && band(actual) === band(expected);
        }));
        return path;
      });
      assert(drawn.size === qualifying.length);
      let paths = initialSlots.map(path => path.filter((id): id is string => id !== null));
      for (const [roundIndex, rawRound] of (tournament.qualifyingRounds as unknown[][]).entries()) {
        const round = rawRound as Record<string, unknown>[];
        let matchIndex = 0;
        paths = paths.map((path, pathIndex) => {
          if (path.length <= 1) return path;
          const slots = roundIndex === 0 ? initialSlots[pathIndex] : path;
          const winners: string[] = [];
          let pathMatchIndex = 0;
          for (let i = 0; i < slots.length; i += 2) {
            const player1 = slots[i]; const player2 = slots[i + 1];
            if (!player1 || !player2) { assert(player1 || player2); winners.push((player1 ?? player2) as string); continue; }
            const match = round[matchIndex++];
            assert(match && match.id === `${template.id}-q${roundIndex + 1}-p${pathIndex + 1}-m${++pathMatchIndex}`
              && match.player1Id === player1 && match.player2Id === player2);
            playerId(match.winnerId, ids); winners.push(match.winnerId);
          }
          return winners;
        });
        assert(matchIndex > 0 && matchIndex === round.length);
      }
      assert(paths.length === qualificationPaths.length);
      paths.forEach((path, i) => assert(sameIds(path, qualificationPaths[i] as string[])));
      if ((tournament.rounds as unknown[]).length > 0) {
        const preview = value.absoluteDay < template.startDay;
        if (!preview) assert(paths.every(path => path.length === 1));
        const qualifiers = preview ? tournament.qualificationDraw.map((path: unknown) => ranking.find(id => (path as unknown[]).includes(id))) : paths.map(path => path[0]);
        const main = new Set([...direct, ...qualifiers.filter((id): id is string => !!id)]);
        const expectedSeeds = ranking.filter(id => main.has(id));
        assert(preview ? sameIds(seeds, expectedSeeds) : seeds.length === expectedSeeds.length && seeds.every(id => main.has(id)));
      }
    }
    if ((tournament.rounds as unknown[]).length > 0) {
      const rounds = tournament.rounds as Record<string, unknown>[][];
      const bracketSize = 2 ** Math.ceil(Math.log2(seeds.length));
      assert(seeds.length >= 2 && rounds.length === Math.log2(bracketSize));
      const order = knockoutSeedOrder(bracketSize);
      const firstRoundIds = rounds[0].flatMap(match => [match.player1Id, match.player2Id]).filter(id => id !== null);
      assert(firstRoundIds.length === seeds.length && new Set(firstRoundIds).size === seeds.length);
      rounds.forEach((round, roundIndex) => {
        assert(round.length === bracketSize / 2 ** (roundIndex + 1));
        round.forEach((match, matchIndex) => {
          if (roundIndex === 0) {
            [match.player1Id, match.player2Id].forEach((id, side) => {
              const expected = order[matchIndex * 2 + side];
              if (expected > seeds.length) { assert(id === null); return; }
              const actual = seeds.indexOf(id as string) + 1;
              const band = (seed: number) => seed <= 2 ? seed : 2 ** Math.floor(Math.log2(seed - 1)) + 1;
              assert(actual > 0 && band(actual) === band(expected));
            });
          } else {
            assert(match.player1Id === rounds[roundIndex - 1][matchIndex * 2].winnerId && match.player2Id === rounds[roundIndex - 1][matchIndex * 2 + 1].winnerId);
          }
        });
      });
    }
    const completionDay = template.roundDays[(tournament.rounds as unknown[]).length - 1];
    if (completionDay !== undefined) for (const type of ['tournamentComplete', 'prize']) notificationDays.set(`${type}:${template.id}`, completionDay);
    array(tournament.awards);
    const awarded = new Set<string>();
    for (const award of tournament.awards) {
      record(award); playerId(award.playerId, ids); assert(entrants.includes(award.playerId) && !awarded.has(award.playerId)); awarded.add(award.playerId);
      assert(award.tournamentId === template.id && completionDay !== undefined && award.absoluteWeek === Math.floor((completionDay - 1) / DAYS_PER_WEEK) + 1);
      assert(['qualifying', 'firstRound', 'roundOf32', 'roundOf16', 'quarterfinalist', 'semifinalist', 'finalist', 'champion'].includes(award.placement as string));
      assert(typeof award.points === 'number' && Number.isFinite(award.points) && award.points >= 0);
      assert(award.points === TIER_PLACEMENT_POINTS[template.tier][award.placement as Placement]);
    }
    if (tournament.status === 'upcoming') {
      assert(value.absoluteDay < template.registrationCloseDay && entrants.length === 0 && ranking.length === 0
        && tournament.championId === null && tournament.awards.length === 0
        && qualificationDraw.length === 0 && (tournament.rounds as unknown[]).length === 0 && (tournament.qualifyingRounds as unknown[]).length === 0);
    }
    if (tournament.status === 'inProgress') {
      assert(value.absoluteDay >= template.registrationCloseDay);
      if (value.absoluteDay < template.startDay) assert((tournament.rounds as unknown[]).length > 0 && seeds.length > 0);
      else assert((tournament.rounds as unknown[]).length > 0 && completionDay !== undefined && value.absoluteDay < completionDay);
    }
    if (tournament.status === 'cancelled') assert(value.absoluteDay >= template.registrationCloseDay && ranking.length === ids.size && entrants.length === 0
      && qualificationDraw.length === 0 && (tournament.rounds as unknown[]).length === 0 && (tournament.qualifyingRounds as unknown[]).length === 0);
    if (tournament.status === 'completed') {
      playerId(tournament.championId, ids);
      const rounds = tournament.rounds as Record<string, unknown>[][];
      assert(rounds.length > 0 && rounds[rounds.length - 1][0].winnerId === tournament.championId);
      assert(completionDay !== undefined && value.absoluteDay >= completionDay);
      assert(entrants.includes(tournament.championId) && awarded.has(tournament.championId) && awarded.size === entrants.length);
      const expected = new Map<string, Placement>();
      rounds.forEach((round, roundIndex) => round.forEach(match => {
        assert(match.winnerId !== null);
        if (match.player1Id === null || match.player2Id === null) return;
        const loser = match.winnerId === match.player1Id ? match.player2Id : match.player1Id;
        playerId(loser, ids);
        const remaining = rounds.length - roundIndex;
        const placement: Placement = remaining === 1 ? 'finalist' : remaining === 2 ? 'semifinalist'
          : remaining === 3 ? 'quarterfinalist' : remaining === 4 ? 'roundOf16' : remaining === 5 ? 'roundOf32' : 'firstRound';
        assert(!expected.has(loser)); expected.set(loser, placement);
      }));
      assert(!expected.has(tournament.championId)); expected.set(tournament.championId, 'champion');
      for (const id of qualifying) if (!seeds.includes(id)) { assert(!expected.has(id)); expected.set(id, 'qualifying'); }
      assert(expected.size === entrants.length);
      for (const award of tournament.awards) {
        record(award); text(award.playerId);
        assert(expected.get(award.playerId) === award.placement);
      }
      const total = [...expected.values()].reduce((sum, placement) => sum + PRIZE_WEIGHTS[placement], 0);
      assert(Object.keys(tournament.prizeAwards).length === entrants.length);
      for (const [id, placement] of expected) assert(tournament.prizeAwards[id] === Math.floor(template.prizePool * PRIZE_WEIGHTS[placement] / total));
    }
    else assert(tournament.championId === null && tournament.awards.length === 0);
  }
  array(value.friendlyMatches);
  const friendlyIds = new Set<string>();
  for (const match of value.friendlyMatches) {
    record(match); text(match.id); assert(!matchIds.has(match.id) && !friendlyIds.has(match.id)); friendlyIds.add(match.id);
    whole(match.absoluteDay, 1, careerDay); whole(match.round, 1, 1);
    playerId(match.player1Id, ids); playerId(match.player2Id, ids);
    assert(match.player1Id !== match.player2Id);
    playerId(match.winnerId, ids); assert(match.winnerId === match.player1Id || match.winnerId === match.player2Id);
    record(match.endEnergy);
    for (const energy of [match.endEnergy.player1, match.endEnergy.player2]) assert(typeof energy === 'number' && Number.isFinite(energy) && energy >= 0 && energy <= 1);
    array(match.games); assert(match.games.length >= GAMES_TO_WIN && match.games.length <= 2 * GAMES_TO_WIN - 1);
    let wins1 = 0; let wins2 = 0;
    for (const game of match.games) {
      record(game); whole(game.player1, 0, Number.MAX_SAFE_INTEGER); whole(game.player2, 0, Number.MAX_SAFE_INTEGER); array(game.points);
      let score1 = 0; let score2 = 0;
      for (const point of game.points) { assert(point === 1 || point === 2); if (point === 1) score1++; else score2++; }
      assert(score1 === game.player1 && score2 === game.player2 && Math.max(score1, score2) >= POINTS_TO_WIN_GAME && Math.abs(score1 - score2) >= 2);
      if (score1 > score2) wins1++; else wins2++;
    }
    assert((wins1 === GAMES_TO_WIN && match.winnerId === match.player1Id) || (wins2 === GAMES_TO_WIN && match.winnerId === match.player2Id));
  }
  const notificationIds = new Set<string>();
  for (const item of value.notifications) {
    record(item); text(item.id); assert(!notificationIds.has(item.id)); notificationIds.add(item.id);
    assert(['draw', 'heroMatch', 'missedEntry', 'tournamentComplete', 'admitted', 'waitlisted', 'fee', 'prize', 'cancelled', 'rejected'].includes(item.type as string));
    whole(item.absoluteDay, 1, value.absoluteDay); text(item.tournamentId); assert(tournamentIds.has(item.tournamentId));
    assert(typeof item.read === 'boolean');
    if (item.type === 'heroMatch') { text(item.matchId); assert(matchIds.has(item.matchId)); }
    else assert(item.matchId === null);
    const tournament = templates.find(entry => entry.id === item.tournamentId);
    const validDay = item.type === 'rejected' && tournament
      ? item.absoluteDay === tournament.registrationCloseDay || item.absoluteDay === tournament.startDay
      : notificationDays.get(item.id) === item.absoluteDay;
    assert(item.id === `${item.type}:${item.matchId ?? item.tournamentId}` && validDay);
  }
  return value as unknown as Career;
}

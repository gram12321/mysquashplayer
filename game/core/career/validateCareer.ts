import {
  COUNTRIES, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN,
  HERO_SKILL_TOTAL, NPC_AGE_MAX, NPC_AGE_MIN, NPC_COUNT, NPC_SKILL_MAX, NPC_SKILL_MIN, CONDITION,
} from '../players/PlayerConstants';
import { GAMES_TO_WIN, POINTS_TO_WIN_GAME } from '../matches/MatchConstants';
import { PLACEMENT_POINTS } from '../rankings/RankingConstants';
import type { Placement } from '../rankings/RankingTypes';
import { DRAW_DAY_OF_WEEK, EVENT_WEEKS, FIELD_SIZE, SEED_ORDER } from '../tournaments/TournamentConstants';
import { createSeason } from '../tournaments/tournamentOperations';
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
    assert(typeof player.isHero === 'boolean');
    if (player.isHero) { heroes++; assert(player.id === value.heroId); }
    const ageMin = player.isHero ? HERO_AGE_MIN : NPC_AGE_MIN;
    const ageMax = player.isHero ? HERO_AGE_MAX : NPC_AGE_MAX;
    whole(player.age, ageMin + value.season - 1, ageMax + value.season - 1);
    record(player.skills);
    record(player.condition);
    for (const value of [player.condition.energy, player.condition.matchForm, player.condition.morale]) {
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
  assert(value.tournaments.length === value.season * EVENT_WEEKS.length);
  const expectedNotifications: { id: string; type: string; absoluteDay: number; tournamentId: string; matchId: string | null }[] = [];
  for (let eventIndex = 0; eventIndex < value.tournaments.length; eventIndex++) {
    const tournament = value.tournaments[eventIndex]; record(tournament);
    const season = Math.floor(eventIndex / EVENT_WEEKS.length) + 1;
    const template = createSeason(season)[eventIndex % EVENT_WEEKS.length];
    assert(tournament.id === template.id && tournament.name === template.name && tournament.country === template.country
      && tournament.city === template.city && tournament.week === template.week && tournament.season === season
      && tournament.absoluteWeek === template.absoluteWeek);
    assert(tournament.status === 'upcoming' || tournament.status === 'inProgress' || tournament.status === 'completed');
    const drawDay = (template.absoluteWeek - 1) * DAYS_PER_WEEK + DRAW_DAY_OF_WEEK;
    const offset = value.absoluteDay - drawDay;
    assert(tournament.status === (offset < 0 ? 'upcoming' : offset < 4 ? 'inProgress' : 'completed'));
    array(tournament.entrants); array(tournament.seeds); array(tournament.rounds); array(tournament.awards);
    if (tournament.status === 'upcoming') {
      assert((tournament.heroEntered === null || typeof tournament.heroEntered === 'boolean') && tournament.entrants.length === 0 && tournament.seeds.length === 0
        && tournament.rounds.length === 0 && tournament.awards.length === 0 && tournament.championId === null);
      continue;
    }
    assert(typeof tournament.heroEntered === 'boolean');
    expectedNotifications.push({ id: `draw:${template.id}`, type: 'draw', absoluteDay: drawDay, tournamentId: template.id, matchId: null });
    const hasMissedEntry = value.notifications.some(item => typeof item === 'object' && item !== null && !Array.isArray(item)
      && (item as Record<string, unknown>).id === `missedEntry:${template.id}`);
    if (hasMissedEntry) {
      assert(!tournament.heroEntered);
      expectedNotifications.push({ id: `missedEntry:${template.id}`, type: 'missedEntry', absoluteDay: drawDay, tournamentId: template.id, matchId: null });
    }
    assert(tournament.entrants.length === FIELD_SIZE && tournament.seeds.length === FIELD_SIZE);
    const entrants = new Set<string>();
    for (const id of tournament.entrants) { playerId(id, ids); assert(!entrants.has(id)); entrants.add(id); }
    assert(entrants.has(value.heroId) === tournament.heroEntered);
    const seeds: string[] = [];
    for (const id of tournament.seeds) { playerId(id, ids); assert(entrants.has(id) && !seeds.includes(id)); seeds.push(id); }
    assert(tournament.rounds.length === 4);
    const winners: (string | null)[][] = [];
    const expectedAwards = new Map<string, Placement>();
    let sawUnplayedRound = false;
    let completedRounds = 0;
    for (let roundIndex = 0; roundIndex < 4; roundIndex++) {
      const round = tournament.rounds[roundIndex]; array(round);
      const matchCount = FIELD_SIZE / (2 ** (roundIndex + 1)); assert(round.length === matchCount);
      const roundWinners: (string | null)[] = [];
      let completedCount = 0;
      for (let matchIndex = 0; matchIndex < round.length; matchIndex++) {
        const match = round[matchIndex]; record(match);
        assert(match.id === `${template.id}-r${roundIndex + 1}-m${matchIndex + 1}` && match.round === roundIndex + 1);
        const expected1 = roundIndex === 0 ? seeds[SEED_ORDER[matchIndex * 2] - 1] : winners[roundIndex - 1][matchIndex * 2];
        const expected2 = roundIndex === 0 ? seeds[SEED_ORDER[matchIndex * 2 + 1] - 1] : winners[roundIndex - 1][matchIndex * 2 + 1];
        assert(match.player1Id === expected1 && match.player2Id === expected2);
        array(match.games);
        if (match.winnerId === null) { assert(match.games.length === 0 && match.endEnergy === null); roundWinners.push(null); continue; }
        record(match.endEnergy);
        for (const energy of [match.endEnergy.player1, match.endEnergy.player2]) {
          assert(typeof energy === 'number' && Number.isFinite(energy) && energy >= 0 && energy <= 1);
        }
        playerId(match.winnerId, ids);
        assert(match.winnerId === match.player1Id || match.winnerId === match.player2Id);
        assert(!sawUnplayedRound && typeof match.player1Id === 'string' && typeof match.player2Id === 'string');
        assert(match.games.length >= GAMES_TO_WIN && match.games.length <= 2 * GAMES_TO_WIN - 1);
        let wins1 = 0; let wins2 = 0;
        for (const game of match.games) {
          record(game); whole(game.player1, 0, Number.MAX_SAFE_INTEGER); whole(game.player2, 0, Number.MAX_SAFE_INTEGER);
          array(game.points);
          let score1 = 0; let score2 = 0;
          for (const point of game.points) {
            assert(Math.max(score1, score2) < POINTS_TO_WIN_GAME || Math.abs(score1 - score2) < 2);
            assert(point === 1 || point === 2);
            if (point === 1) score1++; else score2++;
          }
          assert(score1 === game.player1 && score2 === game.player2);
          assert(Math.max(game.player1, game.player2) >= POINTS_TO_WIN_GAME && Math.abs(game.player1 - game.player2) >= 2);
          assert(Math.min(game.player1, game.player2) < POINTS_TO_WIN_GAME - 1
            ? Math.max(game.player1, game.player2) === POINTS_TO_WIN_GAME
            : Math.abs(game.player1 - game.player2) === 2);
          assert(wins1 < GAMES_TO_WIN && wins2 < GAMES_TO_WIN);
          if (game.player1 > game.player2) wins1++; else wins2++;
        }
        assert((wins1 === GAMES_TO_WIN && match.winnerId === match.player1Id)
          || (wins2 === GAMES_TO_WIN && match.winnerId === match.player2Id));
        const loser = match.winnerId === match.player1Id ? match.player2Id : match.player1Id;
        expectedAwards.set(loser, (['firstRound', 'quarterfinalist', 'semifinalist', 'finalist'] as const)[roundIndex]);
        if (match.player1Id === value.heroId || match.player2Id === value.heroId) {
          expectedNotifications.push({ id: `heroMatch:${match.id}`, type: 'heroMatch', absoluteDay: drawDay + roundIndex + 1,
            tournamentId: template.id, matchId: match.id as string });
        }
        completedCount++; roundWinners.push(match.winnerId);
      }
      assert(completedCount === 0 || completedCount === round.length);
      if (completedCount === 0) sawUnplayedRound = true;
      else completedRounds++;
      winners.push(roundWinners);
    }
    assert(completedRounds === Math.min(4, offset));
    if (tournament.status === 'inProgress') {
      assert(sawUnplayedRound && tournament.awards.length === 0 && tournament.championId === null);
    } else {
      assert(!sawUnplayedRound && typeof tournament.championId === 'string' && tournament.championId === winners[3][0]);
      expectedAwards.set(tournament.championId, 'champion');
      assert(tournament.awards.length === FIELD_SIZE && expectedAwards.size === FIELD_SIZE);
      const awarded = new Set<string>();
      for (const award of tournament.awards) {
        record(award); playerId(award.playerId, ids); assert(!awarded.has(award.playerId)); awarded.add(award.playerId);
        const placement = expectedAwards.get(award.playerId);
        assert(placement !== undefined && award.placement === placement && award.points === PLACEMENT_POINTS[placement]
          && award.tournamentId === tournament.id && award.absoluteWeek === tournament.absoluteWeek);
      }
      expectedNotifications.push({ id: `tournamentComplete:${template.id}`, type: 'tournamentComplete',
        absoluteDay: drawDay + 4, tournamentId: template.id, matchId: null });
    }
  }
  assert(value.notifications.length === expectedNotifications.length);
  for (let index = 0; index < expectedNotifications.length; index++) {
    const actual = value.notifications[index]; record(actual);
    const expected = expectedNotifications[index];
    assert(actual.id === expected.id && actual.type === expected.type && actual.absoluteDay === expected.absoluteDay
      && actual.tournamentId === expected.tournamentId && actual.matchId === expected.matchId && typeof actual.read === 'boolean');
  }
  return value as unknown as Career;
}

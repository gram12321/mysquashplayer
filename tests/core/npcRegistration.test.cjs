// Run with: node --test tests/core/npcRegistration.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const {
  chooseNpcSignup, expectedNpcSignups, getNpcSignupOptions, npcAttractiveness, npcCompetitiveFit, npcSignupScore,
} = require('../../game/core/tournaments/npcRegistration.ts');
const { getHeroRelevantTournamentIds } = require('../../ui/utils/tournamentPresentation.ts');

const player = (id, overrides = {}) => ({
  id, name: id, country: 'Egypt', hometown: 'Cairo', age: 25, isHero: false,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 },
  condition: { energy: 0.6, form: 0.6, matchForm: 0.6, morale: 0.6 },
  balance: 1000, initialRankingPoints: 50, ...overrides,
});

const event = (id, overrides = {}) => ({
  id, name: id, country: 'Egypt', city: 'Cairo', season: 1, week: 1, absoluteWeek: 1,
  drawSize: 32, qualificationCapacity: 0, tier: 'Challenger 6', entryFee: 100,
  prizePool: 6000, prestige: 3, registrationOpenDay: 1, registrationCloseDay: 5,
  startDay: 10, endDay: 14, applications: [], applicationDays: {}, status: 'upcoming',
  waitlist: [], entrants: [], rounds: [], qualifyingRounds: [], awards: [], ...overrides,
});

test('competitive fit gives each Challenger tier a distinct ranking band', () => {
  const tiers = ['Challenger 3', 'Challenger 6', 'Challenger 9', 'Challenger 12', 'Challenger 15'];
  const population = 1001;
  for (let index = 0; index < tiers.length; index++) {
    const center = [0.09, 0.14, 0.19, 0.24, 0.29][index];
    const rank = 1 + Math.round((1 - center) * (population - 1));
    assert.ok(npcCompetitiveFit(rank, tiers[index], population) > 0.98);
    if (index > 0) assert.ok(npcCompetitiveFit(rank, tiers[index], population) > npcCompetitiveFit(rank, tiers[index - 1], population));
  }
});

test('event attractiveness gives rank fit priority while refining it with reward, cost, venue, field and condition', () => {
  const ids = Array.from({ length: 100 }, (_, i) => `p${i + 1}`);
  const candidate = player('p80', { country: 'Denmark', hometown: 'Copenhagen' });
  const tournament = event('challenger-6');
  const score = (p, rank, t) => npcAttractiveness(p, rank, ids, t);
  const baseline = score(candidate, 80, tournament);
  assert.ok(score(candidate, 86, tournament) > score(candidate, 10, tournament), 'competitive fit');
  assert.ok(score(candidate, 80, { ...tournament, prizePool: 10000 }) > baseline, 'prize');
  assert.ok(score(candidate, 80, { ...tournament, entryFee: 0 }) > baseline, 'fee');
  assert.ok(score(candidate, 80, { ...tournament, country: 'Denmark' }) > baseline, 'home country');
  assert.ok(score(candidate, 80, { ...tournament, country: 'Denmark', city: 'Copenhagen' }) > baseline, 'hometown');
  assert.ok(score(candidate, 80, { ...tournament, prestige: 8 }) > baseline, 'prestige');
  assert.ok(score(candidate, 80, { ...tournament, applications: ids.slice(90, 98) }) > baseline, 'similarly ranked applicants');
  assert.ok(score(player('p80', { condition: { energy: 1, form: 1, matchForm: 1, morale: 1 } }), 80, tournament) > baseline, 'condition');
});

test('the per-player/event signup adjustment is stable across repeated evaluations', () => {
  const ids = Array.from({ length: 100 }, (_, i) => `p${i + 1}`);
  const candidate = player('p90', { initialRankingPoints: 27 });
  const tournament = event('stable-event');
  const score = npcSignupScore(candidate, 90, ids, tournament);
  assert.equal(npcSignupScore(candidate, 90, ids, tournament), score);
  assert.equal(npcSignupScore(candidate, 90, ids, event('stable-event')), score);
});

test('signup eligibility and outlook share affordability, commitments, competing choices and score thresholds', () => {
  const ids = Array.from({ length: 100 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`);
  const preferred = event('local-challenger', {
    country: 'Denmark', city: 'Copenhagen', tier: 'Challenger 3', entryFee: 20,
    prizePool: 6000, prestige: 10,
  });
  const alternative = event('away-challenger', {
    country: 'Egypt', city: 'Cairo', tier: 'Challenger 3', entryFee: 20,
    prizePool: 3000, prestige: 3,
  });
  const commitment = event('committed-event', {
    registrationOpenDay: 1, registrationCloseDay: 4, startDay: 8, endDay: 12,
    applications: ['p90'],
  });
  const players = [
    player('p92', { country: 'Denmark', hometown: 'Copenhagen' }),
    player('p91', { balance: 10 }),
    player('p90'),
    player('p20'),
  ];
  const tournaments = [alternative, preferred, commitment];
  const eligible = getNpcSignupOptions(players[0], tournaments, 5);
  assert.deepEqual(eligible.map(item => item.id), ['away-challenger', 'local-challenger']);
  assert.deepEqual(getNpcSignupOptions(players[0], tournaments, 6), [], 'registration closes after the deadline day');
  assert.deepEqual(getNpcSignupOptions({ ...players[0], balance: 10 }, tournaments, 5), [], 'unaffordable events are excluded');
  assert.deepEqual(getNpcSignupOptions(players[2], tournaments, 5), [], 'overlapping commitments exclude both options');

  const choice = chooseNpcSignup(players[0], 92, ids, eligible);
  assert.equal(choice.tournament.id, 'local-challenger');
  const preferredOutlook = expectedNpcSignups(players, ids, preferred, tournaments, 5);
  const alternativeOutlook = expectedNpcSignups(players, ids, alternative, tournaments, 5);
  assert.equal(preferredOutlook.flat().length, 1);
  assert.equal(preferredOutlook.flat()[0].player.id, 'p92');
  assert.ok(preferredOutlook.flat()[0].attractiveness >= 0.82, 'outlook groups use score thresholds');
  assert.equal(alternativeOutlook.flat().length, 0, 'a stronger competing choice is not forecast for this event');
  assert.equal(expectedNpcSignups(players, ids, preferred, tournaments, 6).flat().length, 0);
});

test('calendar relevance follows the hero signup choice while upcoming events and applications remain available', () => {
  const career = core.createCareer({
    name: 'Test Hero', country: 'Denmark', hometown: 'Copenhagen', age: 25,
    skills: { technical: 0.5, physical: 0.5, mental: 0.5 },
  }, 42);
  const hero = career.players.find(item => item.id === career.heroId);
  const ids = core.getRankings(career).map(entry => entry.player.id);
  const rank = ids.indexOf(hero.id) + 1;
  const strong = event('strong-fit', {
    tier: 'Challenger 9', country: hero.country, city: hero.hometown, entryFee: 0,
    registrationOpenDay: career.absoluteDay, registrationCloseDay: career.absoluteDay + 2,
  });
  const closed = event('closed', { registrationOpenDay: career.absoluteDay - 4, registrationCloseDay: career.absoluteDay - 1 });
  const applied = event('already-applied', { applications: [hero.id], tier: 'Diamond', entryFee: 10000 });
  const tournaments = [closed, applied, strong];
  const input = { ...career, tournaments };
  const displayed = input.tournaments.filter(item => item.status === 'upcoming');
  const relevantIds = getHeroRelevantTournamentIds(input);
  const choice = chooseNpcSignup(hero, rank, ids, getNpcSignupOptions(hero, tournaments, career.absoluteDay));
  assert.deepEqual(displayed.map(item => item.id), ['closed', 'already-applied', 'strong-fit']);
  assert.ok(relevantIds.has('already-applied'), 'hero applications stay relevant');
  assert.equal(relevantIds.has('strong-fit'), choice?.tournament.id === 'strong-fit');
  assert.ok(!relevantIds.has('closed'), 'closed events are not eligible choices');
});

test('daily signup uses the stable player-first choice and does not retry competing events', () => {
  const career = core.createCareer({
    name: 'Test Hero', country: 'Denmark', hometown: 'Copenhagen', age: 25,
    skills: { technical: 0.5, physical: 0.5, mental: 0.5 },
  }, 42);
  const candidateId = 'npc-1';
  const players = career.players.map(item => item.id === candidateId
    ? { ...item, balance: 1000, initialRankingPoints: 100 }
    : { ...item, balance: 0, initialRankingPoints: 1 });
  const candidate = players.find(item => item.id === candidateId);
  const makeOpenEvent = (id, country, city, prestige) => event(id, {
    country, city, tier: 'World Championships', entryFee: 20, prizePool: 750000, prestige,
    registrationOpenDay: 2, registrationCloseDay: 5, startDay: 12, endDay: 18,
  });
  const preferred = makeOpenEvent('home-worlds', candidate.country, candidate.hometown, 10);
  const competing = makeOpenEvent('away-worlds', 'Egypt', 'Cairo', 8);
  const tournaments = [competing, preferred];
  const before = { ...career, players, tournaments };
  const rankings = core.getRankings(before).map(entry => entry.player.id);
  const rank = rankings.indexOf(candidateId) + 1;
  const expected = chooseNpcSignup(candidate, rank, rankings, getNpcSignupOptions(candidate, tournaments, 2));
  assert.equal(expected.tournament.id, 'home-worlds');

  const afterFirstDay = core.advanceDay(before);
  assert.deepEqual(afterFirstDay.tournaments.map(item => [item.id, item.applications]), [
    ['away-worlds', []], ['home-worlds', [candidateId]],
  ]);
  const afterSecondDay = core.advanceDay(afterFirstDay);
  assert.deepEqual(afterSecondDay.tournaments.map(item => [item.id, item.applications]), [
    ['away-worlds', []], ['home-worlds', [candidateId]],
  ]);
});

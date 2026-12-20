// Run with: node --test tests/core/condition.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const hero = { name: 'Condition Test', country: 'Denmark', hometown: 'Copenhagen', age: 25,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };
const clamp = value => Math.max(0, Math.min(1, value));
const daily = (c, age = 20) => ({ energy: clamp(c.energy + 0.08 * Math.max(0.5, 1 - Math.max(0, age - 20) * 0.015)), form: c.form + Math.sign(0.5 - c.form) * Math.min(Math.abs(0.5 - c.form), 0.001), matchForm: clamp(c.matchForm - 0.0025),
  morale: c.morale > 0.5 ? Math.max(0.5, c.morale - 0.005) : Math.min(0.5, c.morale + 0.005) });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('daily recovery applies to all players even on an ordinary non-event day', () => {
  let career = core.createCareer(hero, 21);
  career = { ...career, tournaments: [] };
  while (career.absoluteDay < 7) career = core.advanceDay(career);
  career = { ...career, players: career.players.map(p => ({ ...p, condition: { energy: 0.55, form: 0.68, matchForm: 0.73, morale: 0.35 } })) };
  const next = core.advanceDay(career);
  for (const player of next.players) {
    const previous = career.players.find(p => p.id === player.id);
    assert.deepEqual(player.condition, daily(previous.condition, previous.age));
  }
  assert.deepEqual(career.players[0].condition, { energy: 0.55, form: 0.68, matchForm: 0.73, morale: 0.35 });
});

test('match effects apply to winner and loser after daily recovery', () => {
  let before = core.createCareer(hero, 42);
  before = { ...before, tournaments: [before.tournaments[0]] };
  before = core.setTournamentEntry(before, before.tournaments[0].id, true);
  while (before.absoluteDay < before.tournaments[0].startDay - 1) before = core.advanceDay(before);
  const after = core.advanceDay(before); // first round
  for (const match of after.tournaments[0].rounds[0].filter(match => match.games.length)) {
    const points = match.games.reduce((sum, game) => sum + game.player1 + game.player2, 0);
    for (const id of [match.player1Id, match.player2Id]) {
      const old = before.players.find(p => p.id === id);
      const actual = after.players.find(p => p.id === id).condition;
      const start = daily(old.condition, old.age);
      const cost = 0.0025 * (1 + (0.5 - old.skills.physical)) * (1 + (0.7 - start.matchForm) / 2);
      near(actual.energy, clamp(start.energy - points * cost));
      near(actual.form, clamp(start.form + (id === match.winnerId ? 0.02 : -0.02)));
      near(actual.matchForm, clamp(start.matchForm + 0.05));
      near(actual.morale, clamp(start.morale + (id === match.winnerId ? 0.04 : -0.04)));
    }
  }
  assert.deepEqual(after, core.advanceDay(before));
});

test('tournament morale compares final placement against draw seed expectation', () => {
  let career = core.createCareer(hero, 31);
  career = { ...career, tournaments: [career.tournaments[0]] };
  career = core.setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < career.tournaments[0].startDay) career = core.advanceDay(career);
  const completionDay = career.tournaments[0].roundDays[career.tournaments[0].rounds.length - 1];
  while (career.absoluteDay < completionDay - 1) career = core.advanceDay(career);
  const before = career;
  const after = core.advanceDay(before);
  const tournament = after.tournaments[0];
  const stages = tournament.rounds.length;
  const tiers = { firstRound: 0, roundOf32: stages - 5, roundOf16: stages - 4, quarterfinalist: stages - 3, semifinalist: stages - 2, finalist: stages - 1, champion: stages };
  // Non-finalists play no match on the final day, isolating the tournament award.
  for (const award of tournament.awards.filter(a => tournament.seeds.includes(a.playerId) && !['champion', 'finalist'].includes(a.placement))) {
    const seed = tournament.seeds.indexOf(award.playerId) + 1;
    const expected = Math.max(0, stages - Math.ceil(Math.log2(seed)));
    const previous = before.players.find(p => p.id === award.playerId).condition;
    const actual = after.players.find(p => p.id === award.playerId).condition;
    near(actual.morale, clamp(daily(previous, before.players.find(p => p.id === award.playerId).age).morale + (tiers[award.placement] - expected) * 0.03));
  }
  assert.ok(tournament.awards.length > 0);
});

test('age reduces daily recovery and recovery never exceeds full energy', () => {
  const player = core.createCareer(hero, 1).players[0];
  const younger = { ...player, age: 20, condition: { ...player.condition, energy: 0.5 } };
  const older = { ...younger, age: 40 };
  assert.ok(core.recoverPlayerForDay(younger).condition.energy > core.recoverPlayerForDay(older).condition.energy);
  near(core.recoverPlayerForDay({ ...younger, condition: { ...younger.condition, energy: 0.99 } }).condition.energy, 1);
});

test('each point consumes energy, moderated by physical skill and match form', () => {
  const player = core.createCareer(hero, 1).players[0];
  const simulate = (physical, matchForm) => {
    const first = { ...player, skills: { ...player.skills, physical }, condition: { ...player.condition, matchForm } };
    const second = { ...player, id: 'opponent' };
    const result = core.simulateMatch(first, second, { next: () => 0, getState: () => 1 });
    assert.equal(result.games.reduce((sum, game) => sum + game.player1 + game.player2, 0), 33);
    assert.equal(first.condition.energy, 1, 'simulation must not mutate inputs');
    return result.player1.condition.energy;
  };
  assert.ok(simulate(0.7, 0.7) > simulate(0.3, 0.7));
  assert.ok(simulate(0.5, 0.9) > simulate(0.5, 0.3));
  assert.ok(simulate(0.5, 0.7) < 1);
});

test('point probability reacts to fatigue accumulated earlier in the match', () => {
  const player = core.createCareer(hero, 1).players[0];
  const fitter = { ...player, skills: { technical: 0.3, physical: 0.7, mental: 0.5 } };
  const opponent = { ...player, id: 'opponent', skills: { technical: 0.7, physical: 0.3, mental: 0.5 } };
  const result = core.simulateMatch(fitter, opponent, { next: () => 0.5, getState: () => 1 });
  assert.equal(result.games[0].player1, 11);
  assert.equal(result.games[0].player2, 1);
});

test('each condition changes match probability in the expected direction', () => {
  const player = core.createCareer(hero, 1).players[0];
  const base = { ...player, id: 'opponent' };
  const probability = core.pointWinProbability(player, base);
  near(probability, 0.5);
  for (const [key, value] of [['energy', 0.5], ['form', 0.3], ['matchForm', 0.3], ['morale', 0.1]]) {
    const worse = { ...player, condition: { ...player.condition, [key]: value } };
    assert.ok(core.pointWinProbability(worse, base) < probability, `${key} should affect the match`);
    assert.ok(core.pointWinProbability(base, worse) > probability, `${key} should affect either player`);
  }
});

test('country and hometown advantages apply only to matching venues and cancel for matching players', () => {
  const first = core.createCareer(hero, 1).players[0];
  const second = { ...first, id: 'opponent', country: 'Egypt', hometown: 'Cairo' };
  const neutral = core.pointWinProbability(first, second);
  assert.ok(core.pointWinProbability(first, second, { country: first.country, city: 'Paris' }) > neutral);
  assert.ok(core.pointWinProbability(first, second, { country: second.country, city: 'Cairo' }) < neutral);
  near(core.pointWinProbability(first, { ...second, country: first.country, hometown: first.hometown }, { country: first.country, city: first.hometown }), neutral);
  assert.ok(core.pointWinProbability(first, second, { country: 'France', city: first.hometown }) > neutral, 'hometown advantage');
});

test('meeting the seed expectation is morale-neutral for 8, 16, 32 and 64 draws', () => {
  const player = core.createCareer(hero, 1).players[0];
  const cases = [[1, 'champion'], [2, 'finalist'], [3, 'semifinalist'], [4, 'semifinalist'],
    [5, 'quarterfinalist'], [8, 'quarterfinalist'], [9, 'roundOf16'], [16, 'roundOf16'],
    [17, 'roundOf32'], [32, 'roundOf32'], [33, 'firstRound'], [64, 'firstRound']];
  for (const size of [8, 16, 32, 64]) {
    for (const [seed, placement] of cases.filter(([seed]) => seed <= size)) {
      near(core.applyTournamentMorale(player, seed, placement, size).condition.morale, player.condition.morale);
    }
    assert.ok(core.applyTournamentMorale(player, 1, 'finalist', size).condition.morale < player.condition.morale);
    assert.ok(core.applyTournamentMorale(player, size, 'champion', size).condition.morale > player.condition.morale);
  }
});

test('incompatible and out-of-range condition data is rejected', () => {
  const career = core.createCareer(hero, 12);
  for (const badCondition of [undefined, { energy: -1, matchForm: 0.7, morale: 0.5 }, { energy: 1, matchForm: 1.01, morale: 0.5 }, { energy: 1, matchForm: 0.7, morale: null }]) {
    const copy = JSON.parse(JSON.stringify(career));
    copy.players[0].condition = badCondition;
    assert.throws(() => core.validateCareer(copy));
  }
});

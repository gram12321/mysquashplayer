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
const hero = { name: 'Condition Test', country: 'Denmark', age: 25,
  skills: { technical: 50, physical: 50, mental: 50 } };
const clamp = value => Math.max(0, Math.min(100, value));
const daily = (c, age = 20) => ({ energy: clamp(c.energy + 8 * Math.max(0.5, 1 - Math.max(0, age - 20) * 0.015)), matchForm: clamp(c.matchForm - 0.25),
  morale: c.morale > 50 ? Math.max(50, c.morale - 0.5) : Math.min(50, c.morale + 0.5) });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('daily recovery applies to all players even on an ordinary non-event day', () => {
  let career = core.createCareer(hero, 21);
  while (career.absoluteDay < 7) career = core.advanceDay(career);
  career = { ...career, players: career.players.map(p => ({ ...p, condition: { energy: 55, matchForm: 73, morale: 35 } })) };
  const next = core.advanceDay(career);
  for (const player of next.players) {
    const previous = career.players.find(p => p.id === player.id);
    assert.deepEqual(player.condition, daily(previous.condition, previous.age));
  }
  assert.deepEqual(career.players[0].condition, { energy: 55, matchForm: 73, morale: 35 });
});

test('match effects apply to winner and loser after daily recovery', () => {
  let before = core.createCareer(hero, 42);
  before = core.setTournamentEntry(before, before.tournaments[0].id, true);
  before = core.advanceDay(before); // draw
  const after = core.advanceDay(before); // first round
  for (const match of after.tournaments[0].rounds[0]) {
    const points = match.games.reduce((sum, game) => sum + game.player1 + game.player2, 0);
    for (const id of [match.player1Id, match.player2Id]) {
      const old = before.players.find(p => p.id === id);
      const actual = after.players.find(p => p.id === id).condition;
      const start = daily(old.condition, old.age);
      const cost = 0.25 * (1 + (50 - old.skills.physical) / 100) * (1 + (70 - start.matchForm) / 200);
      near(actual.energy, clamp(start.energy - points * cost));
      near(actual.matchForm, clamp(start.matchForm + 5));
      near(actual.morale, clamp(start.morale + (id === match.winnerId ? 4 : -4)));
    }
  }
  assert.deepEqual(after, core.advanceDay(before));
});

test('tournament morale compares final placement against draw seed expectation', () => {
  let career = core.createCareer(hero, 31);
  career = core.setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < 5) career = core.advanceDay(career);
  const before = career;
  const after = core.advanceDay(before);
  const tournament = after.tournaments[0];
  const tiers = { firstRound: 0, quarterfinalist: 1, semifinalist: 2, finalist: 3, champion: 4 };
  // Non-finalists play no match on the final day, isolating the tournament award.
  for (const award of tournament.awards.filter(a => !['champion', 'finalist'].includes(a.placement))) {
    const seed = tournament.seeds.indexOf(award.playerId) + 1;
    const expected = seed === 1 ? 4 : seed === 2 ? 3 : seed <= 4 ? 2 : seed <= 8 ? 1 : 0;
    const previous = before.players.find(p => p.id === award.playerId).condition;
    const actual = after.players.find(p => p.id === award.playerId).condition;
    near(actual.morale, clamp(daily(previous, before.players.find(p => p.id === award.playerId).age).morale + (tiers[award.placement] - expected) * 3));
  }
  assert.ok(tournament.awards.some(a => {
    const seed = tournament.seeds.indexOf(a.playerId) + 1;
    const expected = seed === 1 ? 4 : seed === 2 ? 3 : seed <= 4 ? 2 : seed <= 8 ? 1 : 0;
    return tiers[a.placement] !== expected;
  }), 'Sample includes an above- or below-expectation finish');
});

test('age reduces daily recovery and recovery never exceeds full energy', () => {
  const player = core.createCareer(hero, 1).players[0];
  const younger = { ...player, age: 20, condition: { ...player.condition, energy: 50 } };
  const older = { ...younger, age: 40 };
  assert.ok(core.recoverPlayerForDay(younger).condition.energy > core.recoverPlayerForDay(older).condition.energy);
  near(core.recoverPlayerForDay({ ...younger, condition: { ...younger.condition, energy: 99 } }).condition.energy, 100);
});

test('each point consumes energy, moderated by physical skill and match form', () => {
  const player = core.createCareer(hero, 1).players[0];
  const simulate = (physical, matchForm) => {
    const first = { ...player, skills: { ...player.skills, physical }, condition: { ...player.condition, matchForm } };
    const second = { ...player, id: 'opponent' };
    const result = core.simulateMatch(first, second, { next: () => 0, getState: () => 1 });
    assert.equal(result.games.reduce((sum, game) => sum + game.player1 + game.player2, 0), 33);
    assert.equal(first.condition.energy, 100, 'simulation must not mutate inputs');
    return result.player1.condition.energy;
  };
  assert.ok(simulate(70, 70) > simulate(30, 70));
  assert.ok(simulate(50, 90) > simulate(50, 30));
  assert.ok(simulate(50, 70) < 100);
});

test('point probability reacts to fatigue accumulated earlier in the match', () => {
  const player = core.createCareer(hero, 1).players[0];
  const fitter = { ...player, skills: { technical: 30, physical: 70, mental: 50 } };
  const opponent = { ...player, id: 'opponent', skills: { technical: 70, physical: 30, mental: 50 } };
  const result = core.simulateMatch(fitter, opponent, { next: () => 0.5, getState: () => 1 });
  assert.equal(result.games[0].player1, 11);
  assert.equal(result.games[0].player2, 1);
});

test('each condition changes match probability in the expected direction', () => {
  const player = core.createCareer(hero, 1).players[0];
  const base = { ...player, id: 'opponent' };
  const probability = core.pointWinProbability(player, base);
  near(probability, 0.5);
  for (const [key, value] of [['energy', 50], ['matchForm', 30], ['morale', 10]]) {
    const worse = { ...player, condition: { ...player.condition, [key]: value } };
    assert.ok(core.pointWinProbability(worse, base) < probability, `${key} should affect the match`);
    assert.ok(core.pointWinProbability(base, worse) > probability, `${key} should affect either player`);
  }
});

test('incompatible and out-of-range condition data is rejected', () => {
  const career = core.createCareer(hero, 12);
  for (const badCondition of [undefined, { energy: -1, matchForm: 70, morale: 50 }, { energy: 100, matchForm: 101, morale: 50 }, { energy: 100, matchForm: 70, morale: null }]) {
    const copy = JSON.parse(JSON.stringify(career));
    copy.players[0].condition = badCondition;
    assert.throws(() => core.validateCareer(copy));
  }
});

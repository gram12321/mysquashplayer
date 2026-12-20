// Run with: node --test tests/core/npcRegistration.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { expectedNpcSignups, npcAttractiveness } = require('../../game/core/tournaments/npcRegistration.ts');

test('NPC event attractiveness reflects rank, prize, fee, country, prestige and condition', () => {
  const ids = Array.from({ length: 100 }, (_, i) => `p${i + 1}`);
  const player = { id: 'p80', country: 'Denmark', hometown: 'Copenhagen', balance: 1000, condition: { energy: 0.6, form: 0.6, matchForm: 0.6, morale: 0.6 } };
  const event = { tier: 'Challenger 6', country: 'Egypt', city: 'Cairo', entryFee: 100, prizePool: 6000, prestige: 3, applications: [] };
  const score = (p, rank, t) => npcAttractiveness(p, rank, ids, t);
  const baseline = score(player, 80, event);
  assert.ok(score(player, 100, event) > score(player, 1, event), 'rank fit');
  assert.ok(score(player, 80, { ...event, prizePool: 10000 }) > baseline, 'prize');
  assert.ok(score(player, 80, { ...event, entryFee: 0 }) > baseline, 'affordability');
  assert.ok(score(player, 80, { ...event, country: 'Denmark' }) > baseline, 'home');
  assert.ok(score(player, 80, { ...event, city: 'Copenhagen' }) > baseline, 'hometown');
  assert.ok(score(player, 80, { ...event, prestige: 8 }) > baseline, 'prestige');
  assert.ok(score(player, 80, { ...event, applications: ids.slice(0, 8) }) > baseline, 'strong entrants');
  assert.ok(score({ ...player, condition: { energy: 1, form: 1, matchForm: 1, morale: 1 } }, 80, event) > baseline, 'condition');
});

test('signup outlook ranks non-applicants into four deterministic groups', () => {
  const players = Array.from({ length: 52 }, (_, i) => ({
    id: `p${String(i).padStart(2, '0')}`, isHero: i === 0, country: 'Egypt', balance: 1000,
    hometown: 'Copenhagen', condition: { energy: 0.6, form: 0.6, matchForm: 0.6, morale: 0.6 },
  }));
  const ids = players.map(player => player.id);
  const event = { tier: 'Challenger 6', country: 'Egypt', city: 'Cairo', entryFee: 0, prizePool: 6000, prestige: 3, applications: ['p01'] };
  const groups = expectedNpcSignups(players, ids, event);
  assert.deepEqual(groups.map(group => group.length), [5, 10, 10, 20]);
  const candidates = groups.flat();
  assert.equal(new Set(candidates.map(candidate => candidate.player.id)).size, 45);
  assert.ok(candidates.every(candidate => candidate.player.id !== 'p00' && candidate.player.id !== 'p01'));
  assert.ok(candidates.every((candidate, i) => i === 0 || candidates[i - 1].attractiveness >= candidate.attractiveness));
  assert.deepEqual(expectedNpcSignups(players, ids, event), groups);
});

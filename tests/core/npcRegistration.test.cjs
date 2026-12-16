// Run with: node --test tests/core/npcRegistration.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { npcAttractiveness } = require('../../game/core/tournaments/npcRegistration.ts');

test('NPC event attractiveness reflects rank, prize, fee, country, prestige and condition', () => {
  const ids = Array.from({ length: 100 }, (_, i) => `p${i + 1}`);
  const player = { id: 'p80', country: 'Denmark', balance: 1000, condition: { energy: 0.6, matchForm: 0.6, morale: 0.6 } };
  const event = { tier: 'Challenger', country: 'Egypt', entryFee: 100, prizePool: 5000, prestige: 3, applications: [] };
  const score = (p, rank, t) => npcAttractiveness(p, rank, ids, t);
  const baseline = score(player, 80, event);
  assert.ok(score(player, 100, event) > score(player, 1, event), 'rank fit');
  assert.ok(score(player, 80, { ...event, prizePool: 10000 }) > baseline, 'prize');
  assert.ok(score(player, 80, { ...event, entryFee: 0 }) > baseline, 'affordability');
  assert.ok(score(player, 80, { ...event, country: 'Denmark' }) > baseline, 'home');
  assert.ok(score(player, 80, { ...event, prestige: 8 }) > baseline, 'prestige');
  assert.ok(score(player, 80, { ...event, applications: ids.slice(0, 8) }) > baseline, 'strong entrants');
  assert.ok(score({ ...player, condition: { energy: 1, matchForm: 1, morale: 1 } }, 80, event) > baseline, 'condition');
});

// Run with: node --test tests/core/qualification.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { planQualification, knockoutSeedOrder, createQualificationDraw } = require('../../game/core/tournaments/qualificationOperations.ts');
const { createRandom } = require('../../game/core/random.ts');
const field = count => Array.from({ length: count }, (_, i) => `player-${i + 1}`);

test('24 entrants feed a 16 draw through eight qualifying places', () => {
  const players = field(24);
  const plan = planQualification(players, 16);
  assert.deepEqual(plan.directEntrants, players.slice(0, 8));
  assert.equal(plan.paths.length, 8);
  assert.ok(plan.paths.every(path => path.entrants.length === 2 && path.bracketSize === 2));
  assert.deepEqual(new Set(plan.paths.flatMap(path => path.entrants)), new Set(players.slice(8)));
});

test('non-power-of-two qualifying fields produce enough places without losing entrants', () => {
  for (const [mainSize, count] of [[32, 40], [32, 49], [32, 65], [64, 97], [8, 9], [16, 25]]) {
    const players = field(count);
    const plan = planQualification(players, mainSize);
    assert.equal(plan.directEntrants.length + plan.paths.length, mainSize);
    assert.ok(plan.paths.length <= mainSize / 2);
    assert.deepEqual(plan.directEntrants, players.slice(0, plan.directEntrants.length));
    const qualifying = plan.paths.flatMap(path => path.entrants);
    assert.deepEqual(new Set(qualifying), new Set(players.slice(plan.directEntrants.length)));
    assert.equal(qualifying.length, new Set(qualifying).size);
    assert.ok(plan.paths.every(path => path.entrants.length >= 2 && path.bracketSize >= path.entrants.length));
  }
  const partial = planQualification(field(49), 32);
  assert.ok(partial.paths.some(path => path.entrants.length < path.bracketSize), 'uneven paths require byes');
});

test('underfilled fields go directly to the main draw and invalid fields fail', () => {
  assert.deepEqual(planQualification(field(7), 16), { directEntrants: field(7), paths: [] });
  assert.throws(() => planQualification(['same', 'same'], 16));
  assert.deepEqual(planQualification(field(24), 24), { directEntrants: field(24), paths: [] });
  assert.deepEqual(planQualification(field(48), 48), { directEntrants: field(48), paths: [] });
});

test('qualification protects and draws ranking bands across multi-round paths', () => {
  const players = field(40);
  const plan = planQualification(players, 16);
  const qualifiers = players.slice(plan.directEntrants.length);
  const layouts = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const paths = createQualificationDraw(plan, players, createRandom(seed));
    assert.equal(paths.length, 8);
    assert.ok(paths[0].includes(qualifiers[0]));
    assert.ok(paths[7].includes(qualifiers[1]));
    assert.ok(paths[3].some(id => qualifiers.slice(2, 4).includes(id)));
    assert.ok(paths[4].some(id => qualifiers.slice(2, 4).includes(id)));
    assert.deepEqual(new Set(paths.flat().filter(Boolean)), new Set(qualifiers));
    layouts.add(JSON.stringify(paths));
  }
  assert.ok(layouts.size > 1, 'seed bands are drawn rather than fixed');
});

test('seeded knockout positions keep the top two apart until the final', () => {
  const sixteen = knockoutSeedOrder(16);
  assert.deepEqual(Array.from({ length: 8 }, (_, i) => Math.min(...sixteen.slice(i * 2, i * 2 + 2))), [1, 8, 5, 4, 3, 6, 7, 2]);
  for (const size of [2, 4, 8, 16, 32, 64]) {
    const order = knockoutSeedOrder(size);
    assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: size }, (_, i) => i + 1));
    assert.notEqual(Math.floor(order.indexOf(1) / (size / 2)), Math.floor(order.indexOf(2) / (size / 2)));
    for (let i = 0; i < size; i += 2) assert.equal(order[i] + order[i + 1], size + 1);
  }
  assert.throws(() => knockoutSeedOrder(24));
});

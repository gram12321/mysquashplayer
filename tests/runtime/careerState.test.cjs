// Run with: node --test tests/runtime/careerState.test.cjs
// Compile only the project's TypeScript modules on demand, using its installed compiler.
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(compiled.outputText, filename);
};

const test = require('node:test');
const assert = require('node:assert/strict');
const { makeCareerStore } = require('../../game/state/careerState.ts');
const { createCareer, getCurrentTournament, startTournament, validateCareer } = require('../../game/core/index.ts');

const hero = { name: 'Test Player', country: 'Denmark', age: 25,
  skills: { technical: 50, physical: 50, mental: 50 } };

function memoryStorage(initial = null) {
  let saved = initial;
  let failure = null;
  return {
    get saved() { return saved; },
    failWith(error) { failure = error; },
    async load() {
      if (failure) throw failure;
      return saved === null ? null : structuredClone(saved);
    },
    async save(career) {
      if (failure) throw failure;
      saved = structuredClone(validateCareer(career));
    },
    async reset() {
      if (failure) throw failure;
      saved = null;
    },
  };
}

test('creation and event results are durable and load without rerolling', async () => {
  const storage = memoryStorage();
  const store = makeCareerStore(storage, () => 12345);
  await store.getState().initialize();
  await store.getState().newCareer(hero);
  await store.getState().startTournament(true);
  await store.getState().simulateNextRound();
  const expected = structuredClone(store.getState().career);
  const resumed = makeCareerStore(storage, () => 98765);
  await resumed.getState().initialize();
  assert.deepEqual(resumed.getState().career, expected);
  await resumed.getState().simulateNextRound();
  assert.notDeepEqual(resumed.getState().career, expected);
  assert.deepEqual(resumed.getState().career, storage.saved);
});

test('failed save preserves displayed and saved state; retry commits identical result', async () => {
  const initial = createCareer(hero, 42);
  const storage = memoryStorage(initial);
  const store = makeCareerStore(storage);
  await store.getState().initialize();
  storage.failWith(new Error('disk full'));
  await store.getState().startTournament(true);
  assert.match(store.getState().error, /disk full/);
  assert.deepEqual(store.getState().career, initial);
  assert.deepEqual(storage.saved, initial);
  storage.failWith(null);
  await store.getState().startTournament(true);
  assert.equal(store.getState().error, null);
  assert.equal(getCurrentTournament(store.getState().career).status, 'inProgress');
  assert.deepEqual(store.getState().career, startTournament(initial, true));
  assert.deepEqual(storage.saved, store.getState().career);
});

test('unreadable save is not silently replaced; reset is explicit', async () => {
  let resetCount = 0;
  let writes = 0;
  const storage = {
    async load() { throw new Error('incompatible save'); },
    async save() { writes++; },
    async reset() { resetCount++; },
  };
  const store = makeCareerStore(storage, () => 1);
  await store.getState().initialize();
  assert.equal(store.getState().status, 'error');
  assert.match(store.getState().error, /incompatible/);
  await store.getState().newCareer(hero);
  assert.equal(writes, 0);
  assert.equal(resetCount, 0);
  await store.getState().resetCareer();
  assert.equal(resetCount, 1);
  assert.equal(store.getState().status, 'ready');
  assert.equal(store.getState().career, null);
});

test('busy blocks reentry and the new state is not published until save succeeds', async () => {
  const initial = createCareer(hero, 9);
  let release;
  let writes = 0;
  const storage = {
    async load() { return structuredClone(initial); },
    async save() { writes++; await new Promise(resolve => { release = resolve; }); },
    async reset() {},
  };
  const store = makeCareerStore(storage);
  await store.getState().initialize();
  const pending = store.getState().startTournament(true);
  assert.equal(store.getState().busy, true);
  assert.deepEqual(store.getState().career, initial);
  await store.getState().startTournament(true);
  assert.equal(writes, 1);
  release();
  await pending;
  assert.equal(store.getState().busy, false);
  assert.equal(getCurrentTournament(store.getState().career).status, 'inProgress');
});

test('completed events and season rollover can be resumed without duplicate awards', async () => {
  const storage = memoryStorage();
  let store = makeCareerStore(storage, () => 2026);
  await store.getState().initialize();
  await store.getState().newCareer(hero);
  for (let event = 0; event < 13; event++) {
    await store.getState().startTournament(false);
    await store.getState().simulateTournament();
    assert.equal(store.getState().error, null);
    assert.equal(getCurrentTournament(store.getState().career).awards.length, 16);
    if (event < 12) await store.getState().advanceToNextEvent();
  }
  const atFinal = structuredClone(store.getState().career);
  store = makeCareerStore(storage);
  await store.getState().initialize();
  assert.deepEqual(store.getState().career, atFinal);
  await store.getState().advanceToNextEvent();
  const atRollover = structuredClone(store.getState().career);
  assert.equal(atRollover.season, 2);
  assert.equal(atRollover.week, 1);
  assert.equal(atRollover.tournaments.filter(t => t.status === 'completed').length, 13);
  assert.equal(atRollover.tournaments.reduce((sum, t) => sum + t.awards.length, 0), 13 * 16);
  const resumed = makeCareerStore(storage);
  await resumed.getState().initialize();
  assert.deepEqual(resumed.getState().career, atRollover);
});

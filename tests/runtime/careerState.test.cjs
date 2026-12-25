// Run with: node --test tests/runtime/careerState.test.cjs
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(compiled.outputText, filename);
};
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeCareerStore } = require('../../game/state/careerState.ts');
const { createCareer, advanceDay, setTournamentEntry, validateCareer } = require('../../game/core/index.ts');
const hero = { name: 'Test Player', country: 'Denmark', hometown: 'Copenhagen', age: 25,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };

function memoryStorage(initial = null) {
  let saved = initial; let failure = null;
  return {
    get saved() { return saved; },
    failWith(error) { failure = error; },
    async load() { if (failure) throw failure; return saved === null ? null : structuredClone(saved); },
    async save(career) { if (failure) throw failure; saved = structuredClone(validateCareer(career)); },
    async reset() { if (failure) throw failure; saved = null; },
  };
}

test('daily results and read notifications are durable without rerolling', async () => {
  const storage = memoryStorage();
  const store = makeCareerStore(storage, () => 12345);
  await store.getState().initialize();
  await store.getState().newCareer(hero);
  const eventId = store.getState().career.tournaments[0].id;
  await store.getState().setTournamentEntry(eventId, true);
  while (store.getState().career.absoluteDay < store.getState().career.tournaments[0].startDay) await store.getState().advanceDay();
  const notice = store.getState().career.notifications[0];
  await store.getState().markNotificationRead(notice.id);
  const expected = structuredClone(store.getState().career);
  const resumed = makeCareerStore(storage, () => 98765);
  await resumed.getState().initialize();
  assert.deepEqual(resumed.getState().career, expected);
  await resumed.getState().advanceDay();
  assert.deepEqual(resumed.getState().career, storage.saved);
  assert.deepEqual(resumed.getState().career, advanceDay(expected));
  await resumed.getState().markAllNotificationsRead();
  assert.ok(storage.saved.notifications.every(note => note.read));
});

test('failed save preserves displayed and saved day, results, notices and RNG; retry is identical', async () => {
  let initial = createCareer(hero, 42);
  initial = setTournamentEntry(initial, initial.tournaments[0].id, true);
  while (initial.absoluteDay < initial.tournaments[0].startDay - 1) initial = advanceDay(initial);
  const storage = memoryStorage(initial);
  const store = makeCareerStore(storage);
  await store.getState().initialize();
  storage.failWith(new Error('disk full'));
  await store.getState().advanceDay();
  assert.match(store.getState().error, /disk full/);
  assert.deepEqual(store.getState().career, initial);
  assert.deepEqual(storage.saved, initial);
  storage.failWith(null);
  await store.getState().advanceDay();
  assert.equal(store.getState().error, null);
  assert.deepEqual(store.getState().career, advanceDay(initial));
  assert.ok(store.getState().career.notifications.some(note => note.type === 'heroMatch'));
  assert.deepEqual(storage.saved, store.getState().career);
});

test('friendly match saves the selected opponent fatigue and advanced random state', async () => {
  const storage = memoryStorage();
  const store = makeCareerStore(storage, () => 12345);
  await store.getState().initialize();
  await store.getState().newCareer(hero);
  const before = store.getState().career;
  const opponent = before.players.find(player => !player.isHero);
  await store.getState().playFriendlyMatch(opponent.id);
  const after = store.getState().career;
  assert.notEqual(after.randomState, before.randomState);
  assert.equal(after.friendlyMatches.length, 1);
  assert.equal(after.friendlyMatches[0].winnerId === 'hero' || after.friendlyMatches[0].winnerId === opponent.id, true);
  assert.equal(after.friendlyMatches[0].player1Id, 'hero');
  assert.equal(after.friendlyMatches[0].player2Id, opponent.id);
  assert.ok(after.players.find(player => player.id === 'hero').condition.energy < before.players.find(player => player.id === 'hero').condition.energy);
  assert.ok(after.players.find(player => player.id === opponent.id).condition.energy < opponent.condition.energy);
  assert.deepEqual(storage.saved, after);
});

test('unreadable save is not silently replaced; reset is explicit', async () => {
  let resets = 0; let writes = 0;
  const storage = { async load() { throw new Error('incompatible save'); }, async save() { writes++; }, async reset() { resets++; } };
  const store = makeCareerStore(storage, () => 1);
  await store.getState().initialize();
  assert.equal(store.getState().status, 'error');
  await store.getState().newCareer(hero);
  assert.equal(writes, 0);
  assert.equal(resets, 0);
  await store.getState().resetCareer();
  assert.equal(resets, 1);
  assert.equal(store.getState().career, null);
});

test('busy blocks reentry and no new day is published before its save succeeds', async () => {
  const initial = createCareer(hero, 9);
  let release; let writes = 0;
  const storage = { async load() { return structuredClone(initial); },
    async save() { writes++; await new Promise(resolve => { release = resolve; }); }, async reset() {} };
  const store = makeCareerStore(storage);
  await store.getState().initialize();
  const pending = store.getState().advanceDay();
  assert.equal(store.getState().busy, true);
  assert.deepEqual(store.getState().career, initial);
  await store.getState().advanceDay();
  assert.equal(writes, 1);
  release(); await pending;
  assert.equal(store.getState().busy, false);
  assert.equal(store.getState().career.absoluteDay, 2);
  assert.ok(store.getState().career.notifications.length >= 1);
});

// Run with: node --test tests/runtime/careerStorage.test.cjs
// Exercise adapter serialization and error handling with an injected SQLite API stub.
// This does not substitute for SQLite transaction checks on Android.
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  module._compile(compiled.outputText, filename);
};

let payload = null;
let failWrite = false;
const fakeDb = {
  async execAsync() {},
  async getFirstAsync() { return payload === null ? null : { payload }; },
  async runAsync(sql, value) {
    if (failWrite) throw new Error('disk full');
    if (sql.startsWith('INSERT')) payload = value;
    else if (sql.startsWith('DELETE')) payload = null;
    else throw new Error('Unexpected SQL');
  },
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'expo-sqlite') return { openDatabaseAsync: async () => fakeDb };
  return originalLoad.call(this, request, parent, isMain);
};

const test = require('node:test');
const assert = require('node:assert/strict');
const { careerStorage } = require('../../game/persistence/careerStorage.ts');
const { createCareer, advanceDay, setTournamentEntry } = require('../../game/core/index.ts');
const hero = { name: 'Test Player', country: 'Denmark', hometown: 'Copenhagen', age: 25,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };

test('save validates and round-trips the current career shape', async () => {
  payload = null;
  assert.equal(await careerStorage.load(), null);
  const career = createCareer(hero, 1);
  await careerStorage.save(career);
  assert.deepEqual(await careerStorage.load(), career);
});

test('completed point histories survive storage and resume', async () => {
  let career = createCareer(hero, 1);
  career = setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < career.tournaments[0].startDay) career = advanceDay(career);
  assert.ok(career.tournaments[0].rounds[0].find(match => match.games.length).games[0].points.length > 0);
  await careerStorage.save(career);
  assert.deepEqual(await careerStorage.load(), career);
});

test('malformed or incompatible data remains untouched until explicit reset', async () => {
  for (const bad of ['{', '{}']) {
    payload = bad;
    await assert.rejects(careerStorage.load(), /invalid or incompatible/);
    assert.equal(payload, bad);
  }
  await careerStorage.reset();
  assert.equal(payload, null);
});

test('a failed write propagates and leaves the saved payload untouched', async () => {
  const career = createCareer(hero, 7);
  await careerStorage.save(career);
  const previous = payload;
  failWrite = true;
  await assert.rejects(careerStorage.save(createCareer(hero, 8)), /disk full/);
  assert.equal(payload, previous);
  failWrite = false;
});

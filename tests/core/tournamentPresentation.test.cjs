// Run with: node --test tests/core/tournamentPresentation.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const { getMatchSlots } = require('../../ui/utils/tournamentPresentation.ts');
const player = id => ({ kind: 'player', id });
const match = (id, player1Id, player2Id, winnerId = null) => ({ id, player1Id, player2Id, winnerId });

test('future slots show possible players, not byes, and narrow as results arrive', () => {
  const first = [match('a', 'p1', null, 'p1'), match('b', 'p2', 'p3'), match('c', 'p4', 'p5'), match('d', 'p6', 'p7')];
  const second = [match('e', 'p1', null), match('f', null, null)];
  const final = match('g', null, null);
  const tournament = { rounds: [first, second, [final]], qualificationDraw: [], qualificationPaths: [], admissionRanking: [] };
  assert.deepEqual(getMatchSlots(tournament, first[0]), [[player('p1')], [{ kind: 'bye' }]]);
  assert.deepEqual(getMatchSlots(tournament, second[0]), [[player('p1')], [player('p2'), player('p3')]]);
  assert.deepEqual(getMatchSlots(tournament, final), [[player('p1'), player('p2'), player('p3')], [player('p4'), player('p5'), player('p6'), player('p7')]]);
  first[1].winnerId = 'p3';
  second[0].player2Id = 'p3';
  assert.deepEqual(getMatchSlots(tournament, second[0]), [[player('p1')], [player('p3')]]);
});

test('main draw masks unresolved qualifiers and uses the actual winner of a resolved path', () => {
  const main = match('main', 'direct', 'provisional');
  const qualifying = match('qualifying', 'provisional', 'winner', 'winner');
  const tournament = { rounds: [[main]], qualificationDraw: [['provisional', 'winner']], qualificationPaths: [['provisional', 'winner']], admissionRanking: ['direct', 'provisional', 'winner'] };
  assert.deepEqual(getMatchSlots(tournament, main), [[player('direct')], [{ kind: 'qualifier' }]]);
  assert.deepEqual(getMatchSlots(tournament, qualifying), [[player('provisional')], [player('winner')]]);
  tournament.qualificationPaths = [['winner']];
  assert.deepEqual(getMatchSlots(tournament, main), [[player('direct')], [player('winner')]]);
});

test('my tournaments separates entered events by status in date order', () => {
  const { getMyTournaments } = require('../../ui/utils/tournamentPresentation.ts');
  const tournaments = [
    { id: 'later', heroEntered: true, status: 'upcoming', startDay: 20 },
    { id: 'active', heroEntered: true, status: 'inProgress', startDay: 2 },
    { id: 'other', heroEntered: false, status: 'upcoming', startDay: 1 },
    { id: 'earlier', heroEntered: true, status: 'upcoming', startDay: 10 },
    { id: 'done', heroEntered: true, status: 'completed', startDay: 0 },
  ];
  const career = { tournaments };
  assert.deepEqual(getMyTournaments(career, 'current').map(t => t.id), ['active']);
  assert.deepEqual(getMyTournaments(career, 'upcoming').map(t => t.id), ['earlier', 'later']);
  assert.deepEqual(tournaments.map(t => t.id), ['later', 'active', 'other', 'earlier', 'done']);
});

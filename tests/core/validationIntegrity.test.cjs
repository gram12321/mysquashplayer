const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const hero = { name: 'Integrity', country: 'Denmark', hometown: 'Copenhagen', age: 20, skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };
const copy = value => JSON.parse(JSON.stringify(value));
const rejects = value => assert.throws(() => core.validateCareer(value), /invalid or incompatible/);

test('save rejects tournaments whose phase is impossible for the current day', () => {
  const career = core.createCareer(hero, 21);
  const forged = copy(career);
  forged.tournaments[0].status = 'inProgress';
  rejects(forged);
  const cancelled = copy(career);
  cancelled.tournaments[0].status = 'cancelled';
  rejects(cancelled);
});

test('save rejects missing or altered entry fees', () => {
  let career = core.createCareer(hero, 21);
  const event = career.tournaments[0];
  career = core.setTournamentEntry(career, event.id, true);
  while (career.absoluteDay < event.registrationCloseDay) career = core.advanceDay(career);
  const admitted = career.tournaments.find(tournament => tournament.id === event.id);
  assert.ok(admitted.entrants.includes(career.heroId));
  const missing = copy(career);
  delete missing.tournaments.find(tournament => tournament.id === event.id).feesPaid[career.heroId];
  rejects(missing);
  const altered = copy(career);
  altered.tournaments.find(tournament => tournament.id === event.id).feesPaid[career.heroId]++;
  rejects(altered);
});

test('completed results reject falsified placement, prize and payout records', () => {
  let career = core.createCareer(hero, 21);
  const event = career.tournaments[0];
  while (career.absoluteDay <= event.endDay) career = core.advanceDay(career);
  const completed = career.tournaments.find(tournament => tournament.id === event.id);
  assert.equal(completed.status, 'completed');
  core.validateCareer(copy(career));
  const misplaced = copy(career);
  const changedEvent = misplaced.tournaments.find(tournament => tournament.id === event.id);
  const champion = changedEvent.awards.find(award => award.playerId === changedEvent.championId);
  champion.placement = 'finalist';
  champion.points = core.TIER_PLACEMENT_POINTS[changedEvent.tier].finalist;
  rejects(misplaced);
  const wrongPrize = copy(career);
  wrongPrize.tournaments.find(tournament => tournament.id === event.id).prizeAwards[completed.championId]++;
  rejects(wrongPrize);
  const missingPrize = copy(career);
  delete missingPrize.tournaments.find(tournament => tournament.id === event.id).prizeAwards[completed.championId];
  rejects(missingPrize);
});

test('save rejects missing or forged qualifying paths', () => {
  let career = core.createCareer(hero, 21);
  const event = career.tournaments.find(tournament => tournament.tier === 'Diamond');
  while (career.absoluteDay < event.registrationCloseDay - 1) career = core.advanceDay(career);
  const applicants = career.players.slice(0, 70).map(player => player.id);
  career = { ...career, tournaments: career.tournaments.map(item => item.id === event.id ? { ...item, applications: applicants,
    applicationDays: Object.fromEntries(applicants.map(id => [id, career.absoluteDay])), heroEntered: true } : item) };
  while (career.absoluteDay < event.registrationCloseDay) career = core.advanceDay(career);
  const admitted = career.tournaments.find(tournament => tournament.id === event.id);
  assert.ok(admitted.qualificationPaths.length > 0);
  const corrupt = copy(career);
  corrupt.tournaments.find(tournament => tournament.id === event.id).qualificationPaths = [];
  rejects(corrupt);
});

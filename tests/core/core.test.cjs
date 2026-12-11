// Run with: node --test tests/core/core.test.cjs
// TypeScript is an existing development dependency; this loader keeps the tests
// executable without adding a separate runner or generated files to the repo.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const hero = { name: 'Test Hero', country: 'Denmark', age: 20,
  skills: { technical: 50, physical: 50, mental: 50 } };

test('hero validation, creation, immutable state and deterministic NPC generation', () => {
  assert.throws(() => core.createCareer({ ...hero, name: ' ' }, 1));
  assert.throws(() => core.createCareer({ ...hero, skills: { technical: 70, physical: 70, mental: 70 } }, 1));
  const career = core.createCareer(hero, 123);
  assert.deepEqual(career, core.createCareer(hero, 123));
  assert.equal(career.players.length, 33);
  assert.equal(new Set(career.players.map(player => player.id)).size, 33);
  assert.ok(career.players.slice(1).some(player => player.skills.technical !== player.skills.physical));
  assert.equal(core.validateCareer(JSON.parse(JSON.stringify(career))).heroId, career.heroId);
  const snapshot = JSON.stringify(career);
  core.startTournament(career, true);
  assert.equal(JSON.stringify(career), snapshot);
});

test('entry pool boundaries, seeding, bracket completion and placements', () => {
  let career = core.createCareer(hero, 55);
  const limited = career.players.slice(0, 16);
  const tournament = core.getCurrentTournament(career);
  const ranks = limited.map(player => player.id);
  assert.doesNotThrow(() => core.createDraw(tournament, limited, ranks, career.heroId, true, core.createRandom(1)));
  assert.throws(() => core.createDraw(tournament, limited, ranks, career.heroId, false, core.createRandom(1)));
  career = core.startTournament(career, true);
  let current = core.getCurrentTournament(career);
  assert.equal(new Set(current.entrants).size, 16);
  assert.equal(current.rounds[0][0].player1Id, current.seeds[0]);
  assert.equal(current.rounds[0][0].player2Id, current.seeds[15]);
  assert.equal(current.rounds[0][7].player1Id, current.seeds[1]);
  assert.throws(() => core.startTournament(career, true));
  assert.throws(() => core.advanceToNextEvent(career));
  assert.throws(() => core.simulateTournament(career));
  for (let round = 0; round < 4; round++) {
    career = core.simulateNextRound(career);
    core.validateCareer(JSON.parse(JSON.stringify(career)));
  }
  current = core.getCurrentTournament(career);
  assert.equal(current.status, 'completed');
  assert.equal(current.awards.length, 16);
  assert.equal(new Set(current.awards.map(award => award.playerId)).size, 16);
  assert.equal(current.awards.find(award => award.playerId === current.championId).points, 100);
  assert.equal(current.rounds.flat().length, 15);
  assert.throws(() => core.simulateNextRound(career));
});

test('skip, season rollover, ranking expiration and retained history', () => {
  let career = core.createCareer(hero, 999);
  let firstAward;
  for (let index = 0; index < 13; index++) {
    assert.equal(career.week, 1 + index * 4);
    career = core.startTournament(career, false);
    career = core.simulateTournament(career);
    core.validateCareer(JSON.parse(JSON.stringify(career)));
    if (index === 0) firstAward = core.getCurrentTournament(career).awards[0];
    career = core.advanceToNextEvent(career);
  }
  assert.equal(career.season, 2);
  assert.equal(career.week, 1);
  assert.equal(career.absoluteWeek, 53);
  assert.equal(career.tournaments.length, 26);
  assert.equal(career.players.find(player => player.isHero).age, 21);
  assert.equal(career.tournaments[0].awards.length, 16);
  const awardOnly = { ...career, tournaments: [career.tournaments[0]] };
  assert.equal(core.getRankings({ ...awardOnly, absoluteWeek: firstAward.absoluteWeek + 51 })
    .find(entry => entry.player.id === firstAward.playerId).points, firstAward.points);
  assert.equal(core.getRankings({ ...awardOnly, absoluteWeek: firstAward.absoluteWeek + 52 })
    .find(entry => entry.player.id === firstAward.playerId).points, 0);
  core.validateCareer(JSON.parse(JSON.stringify(career)));
});

test('hero elimination still allows simulation and continued careers across two seasons', () => {
  let career;
  for (let seed = 1; seed <= 30; seed++) {
    let candidate = core.startTournament(core.createCareer(hero, seed), true);
    candidate = core.simulateNextRound(candidate);
    const firstRound = core.getCurrentTournament(candidate).rounds[0];
    const heroMatch = firstRound.find(match => match.player1Id === candidate.heroId || match.player2Id === candidate.heroId);
    if (heroMatch.winnerId !== candidate.heroId) { career = candidate; break; }
  }
  assert.ok(career, 'A deterministic sample should contain a first-round hero loss');
  for (let round = 1; round < 4; round++) career = core.simulateNextRound(career);
  assert.equal(core.getCurrentTournament(career).status, 'completed');
  career = core.advanceToNextEvent(career);
  while (career.season <= 2) {
    career = core.startTournament(career, false);
    career = core.simulateTournament(career);
    career = core.advanceToNextEvent(career);
  }
  assert.equal(career.absoluteWeek, 105);
  assert.equal(career.tournaments.length, 39);
  assert.equal(career.tournaments.filter(event => event.status === 'completed').length, 26);
  assert.equal(new Set(career.tournaments.map(event => event.id)).size, 39);
  core.validateCareer(JSON.parse(JSON.stringify(career)));
});

test('malformed saves fail rather than repairing bracket, scores, awards or random state', () => {
  let career = core.startTournament(core.createCareer(hero, 4), false);
  career = core.simulateTournament(career);
  const copy = () => JSON.parse(JSON.stringify(career));
  const wrongScore = copy(); wrongScore.tournaments[0].rounds[0][0].games[0] = { player1: 11, player2: 10 };
  const wrongSlot = copy(); wrongSlot.tournaments[0].rounds[1][0].player1Id = 'hero';
  const wrongAward = copy(); wrongAward.tournaments[0].awards[0].points++;
  const badRandom = copy(); badRandom.randomState = 0;
  const invalidSkills = copy(); invalidSkills.players[0].skills = { technical: 100, physical: 49, mental: 1 };
  const missingEvent = copy(); missingEvent.tournaments.pop();
  for (const bad of [wrongScore, wrongSlot, wrongAward, badRandom, invalidSkills, missingEvent]) assert.throws(() => core.validateCareer(bad));
});

test('seeded match balance at gaps 0, 10 and 20', () => {
  const player = (id, skill) => ({ id, name: id, country: 'Denmark', age: 25, isHero: false,
    skills: { technical: skill, physical: skill, mental: skill } });
  const count = 3000;
  const random = core.createRandom(43821);
  const rates = [0, 10, 20].map(gap => {
    let wins = 0;
    for (let index = 0; index < count; index++) {
      const result = core.simulateMatch(player('a', 40 + gap), player('b', 40), random);
      if (result.winnerId === 'a') wins++;
      assert.ok(result.games.length >= 3 && result.games.length <= 5);
      for (const score of result.games) {
        assert.ok(Math.max(score.player1, score.player2) >= 11);
        assert.ok(Math.abs(score.player1 - score.player2) >= 2);
      }
    }
    return wins / count;
  });
  console.log(`Seeded match balance (${count} matches/gap; seed 43821): 0 = ${(rates[0] * 100).toFixed(1)}%, 10 = ${(rates[1] * 100).toFixed(1)}%, 20 = ${(rates[2] * 100).toFixed(1)}%`);
  assert.ok(rates[0] > 0.46 && rates[0] < 0.54);
  assert.ok(rates[1] > rates[0] && rates[2] > rates[1]);
});

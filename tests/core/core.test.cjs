// Run with: node --test tests/core/core.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const hero = { name: 'Test Hero', country: 'Denmark', hometown: 'Copenhagen', age: 20,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };
const validate = career => core.validateCareer(JSON.parse(JSON.stringify(career)));

test('season registration never opens before its events exist', () => {
  for (const season of [1, 2, 3]) {
    const firstDay = (season - 1) * core.WEEKS_PER_SEASON * core.DAYS_PER_WEEK + 1;
    for (const event of core.createSeason(season)) {
      assert.ok(event.registrationOpenDay >= firstDay);
      assert.ok(event.registrationOpenDay < event.registrationCloseDay);
    }
  }
});

test('creation and daily scheduling are deterministic and preserve the initial entry opportunity', () => {
  assert.throws(() => core.createCareer({ ...hero, name: ' ' }, 1));
  assert.throws(() => core.createCareer({ ...hero, skills: { technical: 0.7, physical: 0.7, mental: 0.7 } }, 1));
  let career = core.createCareer(hero, 123);
  assert.deepEqual(career, core.createCareer(hero, 123));
  assert.ok(career.players.length > 64);
  assert.equal(career.dayOfWeek, 1);
  const event = core.getNextTournament(career);
  assert.equal(core.getTournamentDrawDay(event), event.registrationCloseDay);
  const snapshot = JSON.stringify(career);
  career = core.setTournamentEntry(career, event.id, true);
  assert.notEqual(JSON.stringify(career), snapshot);
  let repeated = core.setTournamentEntry(core.createCareer(hero, 123), event.id, true);
  for (let day = 2; day <= event.endDay; day++) {
    career = core.advanceDay(career);
    repeated = core.advanceDay(repeated);
    assert.deepEqual(career, repeated);
    assert.equal(career.absoluteDay, day);
    validate(career);
  }
  const tournament = career.tournaments[0];
  assert.equal(new Set(tournament.entrants).size, tournament.entrants.length);
  assert.equal(tournament.rounds[0][0].player1Id, tournament.seeds[0]);
  assert.equal(tournament.awards.length, tournament.entrants.length);
  assert.ok(tournament.awards.find(award => award.playerId === tournament.championId).points > 0);
  assert.ok(career.notifications.some(note => note.type === 'draw'));
  assert.ok(career.notifications.some(note => note.type === 'heroMatch'));
  assert.ok(career.notifications.some(note => note.type === 'tournamentComplete' && note.tournamentId === tournament.id));
  assert.throws(() => core.setTournamentEntry(career, event.id, true));
});

test('missed entry and explicit withdrawal are distinct; future entries are allowed', () => {
  let career = core.createCareer(hero, 44);
  const first = career.tournaments[0];
  const second = career.tournaments[1];
  career = core.setTournamentEntry(career, second.id, true);
  while (career.absoluteDay < first.registrationCloseDay) career = core.advanceDay(career);
  assert.equal(career.tournaments[0].heroEntered, null);
  assert.ok(!career.notifications.some(note => note.type === 'missedEntry' && note.tournamentId === first.id));
  assert.equal(career.tournaments[1].heroEntered, true);
  assert.throws(() => core.setTournamentEntry(career, first.id, true));
  let withdrawn = core.createCareer(hero, 44);
  withdrawn = core.setTournamentEntry(withdrawn, first.id, true);
  withdrawn = core.setTournamentEntry(withdrawn, first.id, false);
  while (withdrawn.absoluteDay < first.registrationCloseDay) withdrawn = core.advanceDay(withdrawn);
  assert.equal(withdrawn.tournaments[0].heroEntered, false);
  assert.ok(!withdrawn.notifications.some(note => note.type === 'missedEntry' && note.tournamentId === first.id));
  validate(career); validate(withdrawn);
});

test('missed-entry notices are limited to tournaments the hero would choose', () => {
  let career = core.createCareer(hero, 44);
  const lastCloseDay = Math.max(...career.tournaments.slice(0, 5).map(event => event.registrationCloseDay));
  while (career.absoluteDay < lastCloseDay) {
    const closeDay = career.absoluteDay + 1;
    const closingToday = career.tournaments.filter(event => event.registrationCloseDay === closeDay && event.heroEntered === null);
    const rankings = core.getRankings(career).map(entry => entry.player.id);
    const heroPlayer = career.players.find(player => player.id === career.heroId);
    const heroRank = rankings.indexOf(career.heroId) + 1;
    const expected = closingToday.filter(event => {
      const options = core.getNpcSignupOptions(heroPlayer, career.tournaments, closeDay);
      return core.chooseNpcSignup(heroPlayer, heroRank, rankings, options)?.tournament.id === event.id;
    }).map(event => event.id);
    const after = core.advanceDay(career);
    const actual = after.notifications.filter(note => note.type === 'missedEntry' && note.absoluteDay === after.absoluteDay).map(note => note.tournamentId);
    assert.deepEqual(actual.sort(), expected.sort());
    career = after;
  }
});

test('time, tournaments, rankings and notices survive season rollover', () => {
  let career = core.createCareer(hero, 999);
  let last;
  for (let day = 2; day <= 365; day++) {
    career = core.advanceDay(career);
    if (day === 360) last = career.tournaments[24];
  }
  assert.equal(last.status, 'completed');
  assert.equal(career.absoluteDay, 365);
  assert.equal(career.season, 2);
  assert.equal(career.week, 1);
  assert.equal(career.dayOfWeek, 1);
  assert.equal(career.absoluteWeek, 53);
  assert.equal(career.tournaments.length, core.createSeason(1).length + core.createSeason(2).length);
  assert.ok(career.tournaments.filter(event => event.season === 1 && event.status === 'completed').length > 0);
  assert.equal(career.players.find(player => player.isHero).age, 21);
  const newEvent = core.getNextTournament(career);
  assert.equal(newEvent.season, 2);
  while (career.absoluteDay < newEvent.registrationOpenDay) career = core.advanceDay(career);
  career = core.setTournamentEntry(career, newEvent.id, true);
  career = core.advanceDay(career);
  assert.equal(career.tournaments.find(event => event.id === newEvent.id).heroEntered, true);
  validate(career);
  const award = career.tournaments[0].awards[0];
  const awardOnly = { ...career, players: career.players.map(player => ({ ...player, initialRankingPoints: 0 })), tournaments: [career.tournaments[0]] };
  assert.equal(core.getRankings({ ...awardOnly, absoluteWeek: award.absoluteWeek + 51 }).find(entry => entry.player.id === award.playerId).points, award.points);
  assert.equal(core.getRankings({ ...awardOnly, absoluteWeek: award.absoluteWeek + 52 }).find(entry => entry.player.id === award.playerId).points, 0);
});

test('a hero elimination does not stop the event or duplicate later notifications', () => {
  let career;
  for (let seed = 1; seed <= 30; seed++) {
    let candidate = core.createCareer(hero, seed);
    candidate = core.setTournamentEntry(candidate, candidate.tournaments[0].id, true);
    while (candidate.absoluteDay < candidate.tournaments[0].startDay) candidate = core.advanceDay(candidate);
    const heroMatch = candidate.tournaments[0].rounds[0].find(match => match.player1Id === candidate.heroId || match.player2Id === candidate.heroId);
    if (heroMatch && heroMatch.winnerId !== candidate.heroId) { career = candidate; break; }
  }
  assert.ok(career, 'A deterministic sample should contain a first-round hero loss');
  const heroNotices = career.notifications.filter(note => note.type === 'heroMatch').length;
  while (career.absoluteDay < career.tournaments[0].endDay) career = core.advanceDay(career);
  assert.equal(career.tournaments[0].status, 'completed');
  assert.equal(career.notifications.filter(note => note.type === 'heroMatch').length, heroNotices);
  assert.equal(career.notifications.filter(note => note.type === 'tournamentComplete' && note.tournamentId === career.tournaments[0].id).length, 1);
  validate(career);
});

test('read state is durable and incompatible schedules, notices and old saves are rejected', () => {
  let career = core.createCareer(hero, 4);
  career = core.setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < career.tournaments[0].endDay) career = core.advanceDay(career);
  career = core.markNotificationRead(career, career.notifications[0].id);
  assert.equal(career.notifications[0].read, true);
  career = core.markAllNotificationsRead(career);
  assert.ok(career.notifications.every(note => note.read));
  assert.throws(() => core.markNotificationRead(career, 'missing'));
  const copy = () => JSON.parse(JSON.stringify(career));
  const old = copy(); delete old.absoluteDay;
  const wrongDay = copy(); wrongDay.dayOfWeek = 5;
  const wrongScore = copy(); wrongScore.tournaments[0].rounds[0][0].games[0] = { player1: 11, player2: 10 };
  const wrongSlot = copy(); wrongSlot.tournaments[0].rounds[1][0].player1Id = 'hero';
  const wrongAward = copy(); wrongAward.tournaments[0].awards[0].points++;
  const badNotice = copy(); badNotice.notifications[0].absoluteDay++;
  const duplicateNotice = copy(); duplicateNotice.notifications.push(duplicateNotice.notifications[0]);
  const badRandom = copy(); badRandom.randomState = 0;
  const missingEvent = copy(); missingEvent.tournaments.pop();
  for (const bad of [old, wrongDay, wrongScore, wrongSlot, wrongAward, badNotice, duplicateNotice, badRandom, missingEvent]) assert.throws(() => core.validateCareer(bad));
  validate(career);
});

test('seeded match balance at gaps 0, 10 and 20', () => {
  const player = (id, skill) => ({ id, name: id, country: 'Denmark', hometown: 'Copenhagen', age: 25, isHero: false,
    skills: { technical: skill, physical: skill, mental: skill },
    condition: { energy: 1, form: 0.5, matchForm: 0.7, morale: 0.5 } });
  const count = 3000;
  const random = core.createRandom(43821);
  const rates = [0, 10, 20].map(gap => {
    let wins = 0;
    for (let index = 0; index < count; index++) {
      const result = core.simulateMatch(player('a', (40 + gap) / 100), player('b', 0.4), random);
      if (result.winnerId === 'a') wins++;
      assert.ok(result.games.length >= 3 && result.games.length <= 5);
      for (const score of result.games) {
        assert.ok(Math.max(score.player1, score.player2) >= 11);
        assert.ok(Math.abs(score.player1 - score.player2) >= 2);
      }
    }
    return wins / count;
  });
  assert.ok(rates[0] > 0.46 && rates[0] < 0.54);
  assert.ok(rates[1] > rates[0] && rates[2] > rates[1]);
});

test('point histories reproduce game scores and reject invalid saved sequences', () => {
  let career = core.createCareer(hero, 4);
  career = core.setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < career.tournaments[0].startDay) career = core.advanceDay(career);
  const matches = career.tournaments[0].rounds[0];
  for (const match of matches) {
    for (const game of match.games) {
      let a = 0, b = 0;
      for (const [index, winner] of game.points.entries()) {
        assert.ok(winner === 1 || winner === 2);
        if (winner === 1) a++; else b++;
        if (index < game.points.length - 1) {
          assert.ok(Math.max(a, b) < 11 || Math.abs(a - b) < 2, 'game cannot continue after a win');
        }
      }
      assert.equal(a, game.player1);
      assert.equal(b, game.player2);
    }
  }
  validate(career);
  const copy = () => JSON.parse(JSON.stringify(career));
  const gameOf = state => state.tournaments[0].rounds[0].find(match => match.games.length).games[0];
  const missing = copy(); delete gameOf(missing).points;
  const invalid = copy(); gameOf(invalid).points[0] = 3;
  const mismatch = copy(); gameOf(mismatch).points.pop();
  const early = copy();
  const game = early.tournaments[0].rounds[0].flatMap(match => match.games).find(g => Math.min(g.player1, g.player2) > 0);
  assert.ok(game);
  const winner = game.player1 > game.player2 ? 1 : 2;
  const loser = winner === 1 ? 2 : 1;
  game.points = [...Array(11).fill(winner), ...Array(winner === 1 ? game.player2 : game.player1).fill(loser), ...Array((winner === 1 ? game.player1 : game.player2) - 11).fill(winner)];
  for (const bad of [missing, invalid, mismatch, early]) assert.throws(() => core.validateCareer(bad));
});

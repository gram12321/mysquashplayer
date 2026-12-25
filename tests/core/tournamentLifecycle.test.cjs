// Run with: node --test tests/core/tournamentLifecycle.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const operations = require('../../game/core/tournaments/tournamentOperations.ts');
const hero = { name: 'Test Hero', country: 'Denmark', hometown: 'Copenhagen', age: 20, skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };

test('qualification keeps winners on their original bracket paths across multiple rounds', () => {
  const career = core.createCareer(hero, 21);
  const players = career.players.slice(0, 8);
  const ids = players.map(player => player.id);
  const slots = [ids[0], ids[7], ids[3], ids[4], ids[2], ids[5], ids[6], ids[1]];
  const tournament = { ...career.tournaments[0], admissionRanking: ids, qualificationDraw: [slots], qualificationPaths: [slots], qualifyingRounds: [] };
  const rng = core.createRandom(123);
  let state = operations.playQualificationRound(tournament, players, rng);
  const first = state.tournament.qualifyingRounds[0];
  assert.equal(first.length, 4);
  const positions = first.map(match => [match.player1Id, match.player2Id]);
  assert.ok(positions[0].includes(ids[0]));
  assert.ok(positions[3].includes(ids[1]));
  assert.ok(positions[1].some(id => id === ids[2] || id === ids[3]));
  assert.ok(positions[2].some(id => id === ids[2] || id === ids[3]));
  state = operations.playQualificationRound(state.tournament, state.players, rng);
  const second = state.tournament.qualifyingRounds[1];
  assert.equal(second.length, 2);
  assert.deepEqual([second[0].player1Id, second[0].player2Id], [first[0].winnerId, first[1].winnerId]);
  assert.deepEqual([second[1].player1Id, second[1].player2Id], [first[2].winnerId, first[3].winnerId]);
  state = operations.playQualificationRound(state.tournament, state.players, rng);
  assert.deepEqual([state.tournament.qualifyingRounds[2][0].player1Id, state.tournament.qualifyingRounds[2][0].player2Id],
    second.map(match => match.winnerId));
});

test('qualifiers are randomly mixed with lower-ranked direct entrants in the main draw', () => {
  const career = core.createCareer(hero, 44);
  const players = career.players.slice(0, 20);
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 16, qualificationCapacity: 16, entryFee: 0, applications: ids };
  let state = operations.admitTournament(event, players, ids, core.createRandom(1));
  state = operations.playQualificationRound(state.tournament, state.players, core.createRandom(28));
  const qualifiers = new Set(state.tournament.qualificationPaths.map(path => path[0]));
  assert.equal(qualifiers.size, 4);
  const matchesForSeedOne = new Set();
  for (let seed = 1; seed <= 80; seed++) {
    const draw = operations.createMainDraw(state.tournament, core.createRandom(seed));
    assert.ok([...qualifiers].every(id => draw.seeds.includes(id)), 'the completed qualification winners enter the draw');
    for (const match of draw.rounds[0]) {
      const pair = [match.player1Id, match.player2Id];
      assert.equal(pair.filter(id => ids.slice(0, 8).includes(id)).length, 1);
      if (pair.includes(ids[0])) matchesForSeedOne.add(qualifiers.has(pair.find(id => id !== ids[0])));
    }
  }
  assert.deepEqual(matchesForSeedOne, new Set([true, false]), 'seed 1 can face a qualifier or a direct entrant');
});

test('a provisional main draw retains its slots when qualifiers are resolved', () => {
  const career = core.createCareer(hero, 45);
  const players = career.players.slice(0, 20);
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 16, qualificationCapacity: 16, entryFee: 0, applications: ids };
  const rng = core.createRandom(45);
  const admitted = operations.admitTournament(event, players, ids, rng);
  const provisional = operations.createMainDraw(admitted.tournament, rng);
  const qualified = operations.playQualificationRound(provisional, admitted.players, rng);
  const replacements = new Map(qualified.tournament.qualificationDraw.map((path, index) => [
    ids.find(id => path.includes(id)), qualified.tournament.qualificationPaths[index][0],
  ]));
  const resolved = operations.createMainDraw(qualified.tournament, rng);
  const slots = draw => draw.rounds[0].flatMap(match => [match.player1Id, match.player2Id]);
  assert.deepEqual(slots(resolved), slots(provisional).map(id => replacements.get(id) ?? id));
  assert.ok(qualified.tournament.qualificationPaths.every(path => resolved.seeds.includes(path[0])));
});

test('16-player draws randomize protected seed bands in bracket order', () => {
  const career = core.createCareer(hero, 42);
  const ids = career.players.slice(0, 16).map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 16, qualificationCapacity: 0, entryFee: 0, applications: ids };
  const admitted = operations.admitTournament(event, career.players, ids, core.createRandom(1)).tournament;
  const draws = Array.from({ length: 20 }, (_, i) => operations.createMainDraw(admitted, core.createRandom(i + 1)));
  for (const draw of draws) {
    const matches = draw.rounds[0].map(match => [match.player1Id, match.player2Id].map(id => ids.indexOf(id) + 1));
    assert.ok(matches[0].includes(1)); assert.ok(matches[7].includes(2));
    assert.ok(matches[3].some(seed => seed === 3 || seed === 4));
    assert.ok(matches[4].some(seed => seed === 3 || seed === 4));
    for (const index of [1, 2, 5, 6]) assert.ok(matches[index].some(seed => seed >= 5 && seed <= 8));
  }
  assert.ok(new Set(draws.map(draw => JSON.stringify(draw.rounds[0]))).size > 1);
});

test('40 accepted applicants pay once, qualify for a 24-player field, and finish a valid knockout', () => {
  const career = core.createCareer(hero, 42);
  const players = career.players.slice(0, 40).map(player => ({ ...player, balance: 1000 }));
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 32, qualificationCapacity: 32,
    entryFee: 50, prizePool: 5000, applications: ids };
  let state = operations.admitTournament(event, players, ids, core.createRandom(1));
  assert.equal(state.tournament.entrants.length, 40);
  assert.equal(state.tournament.directEntrants.length, 20);
  assert.equal(state.tournament.qualificationPaths.length, 4);
  assert.ok(state.players.every(player => player.balance === 950));
  const rng = core.createRandom(123);
  while (state.tournament.qualificationPaths.some(path => path.length > 1)) {
    state = operations.playQualificationRound(state.tournament, state.players, rng);
  }
  assert.equal(state.tournament.qualifyingRounds.flat().filter(match => match.games.length).length, 16);
  state.tournament = operations.createMainDraw(state.tournament, rng);
  assert.equal(state.tournament.seeds.length, 24);
  assert.equal(state.tournament.rounds.length, 5);
  while (state.tournament.status !== 'completed') state = operations.playRound(state.tournament, state.players, rng);
  assert.ok(state.tournament.championId);
  assert.equal(new Set(state.tournament.awards.map(award => award.playerId)).size, 40);
  assert.equal(state.tournament.awards.length, 40);
});

test('admission charges only accepted affordable entrants and ranks its waitlist', () => {
  const career = core.createCareer(hero, 15);
  const players = career.players.slice(0, 12).map((player, index) => ({ ...player, balance: index === 1 ? 0 : 100 }));
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 8, qualificationCapacity: 0,
    entryFee: 50, applications: ids };
  const result = operations.admitTournament(event, players, ids, core.createRandom(1));
  assert.equal(result.tournament.entrants.length, 8);
  assert.ok(!result.tournament.entrants.includes(ids[1]));
  assert.deepEqual(result.tournament.waitlist, ids.slice(9));
  assert.equal(result.players[1].balance, 0);
  assert.equal(result.players[9].balance, 100);
  assert.equal(result.players[0].balance, 50);
});

test('uneven qualifying paths give byes without extra matches and produce a 24-player field', () => {
  const career = core.createCareer(hero, 63);
  const players = career.players.slice(0, 49).map(player => ({ ...player, balance: 1000 }));
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 32, qualificationCapacity: 32, entryFee: 0, applications: ids };
  let state = operations.admitTournament(event, players, ids, core.createRandom(1));
  assert.equal(state.tournament.qualificationPaths.length, 4);
  const rng = core.createRandom(44);
  state = operations.playQualificationRound(state.tournament, state.players, rng);
  assert.ok(state.tournament.qualificationPaths.some(path => path.length > 1));
  while (state.tournament.qualificationPaths.some(path => path.length > 1)) state = operations.playQualificationRound(state.tournament, state.players, rng);
  assert.equal(state.tournament.qualifyingRounds.flat().filter(match => match.games.length).length, 49 - 24);
  const draw = operations.createMainDraw(state.tournament, rng);
  assert.equal(draw.seeds.length, 24);
  assert.equal(new Set(draw.seeds).size, 24);
});

test('underfilled main draw assigns byes without simulating a win', () => {
  const career = core.createCareer(hero, 64);
  const players = career.players.slice(0, 6);
  const ids = players.map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 8, qualificationCapacity: 8, entryFee: 0, applications: ids };
  const state = operations.admitTournament(event, players, ids, core.createRandom(1));
  const draw = operations.createMainDraw(state.tournament, core.createRandom(64));
  const byes = draw.rounds[0].filter(match => match.winnerId && !match.player1Id !== !match.player2Id);
  assert.equal(byes.length, 2);
  assert.deepEqual(new Set(byes.map(match => match.winnerId)), new Set(ids.slice(0, 2)));
  assert.ok(byes.every(match => match.games.length === 0 && match.endEnergy === null));
  assert.deepEqual(state.players.map(player => player.condition), players.map(player => player.condition));
});

test('withdrawing a direct entrant on draw day rebuilds the published bracket', () => {
  const career = core.createCareer(hero, 30);
  const ids = career.players.slice(0, 10).map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 8, qualificationCapacity: 0, entryFee: 0,
    applications: ids, heroEntered: true };
  const random = core.createRandom(30);
  const admitted = operations.admitTournament(event, career.players, ids, random);
  const draw = operations.createMainDraw(admitted.tournament, random);
  assert.ok(draw.seeds.includes(career.heroId));
  const replacement = draw.waitlist[0];
  const before = { ...career, absoluteDay: event.registrationCloseDay, players: admitted.players,
    randomState: random.getState(), tournaments: [draw] };
  const result = core.setTournamentEntry(before, event.id, false).tournaments[0];
  assert.ok(!result.seeds.includes(career.heroId));
  assert.ok(result.seeds.includes(replacement));
  assert.ok(!result.rounds.flat().some(match => match.player1Id === career.heroId || match.player2Id === career.heroId));
  assert.ok(result.rounds[0].some(match => match.player1Id === replacement || match.player2Id === replacement));
});

test('withdrawing the penultimate entrant clears the cancelled draw', () => {
  const career = core.createCareer(hero, 31);
  const ids = career.players.slice(0, 2).map(player => player.id);
  const event = { ...career.tournaments[0], drawSize: 8, qualificationCapacity: 0, entryFee: 0,
    applications: ids, heroEntered: true };
  const random = core.createRandom(31);
  const admitted = operations.admitTournament(event, career.players, ids, random);
  const draw = operations.createMainDraw(admitted.tournament, random);
  const before = { ...career, absoluteDay: event.registrationCloseDay, players: admitted.players,
    randomState: random.getState(), tournaments: [draw] };
  const result = core.setTournamentEntry(before, event.id, false).tournaments[0];
  assert.equal(result.status, 'cancelled');
  assert.deepEqual(result.seeds, []);
  assert.deepEqual(result.rounds, []);
});

test('withdrawing from the waitlist leaves the published draw and random state unchanged', () => {
  const career = core.createCareer(hero, 32);
  const ids = [...career.players.filter(player => !player.isHero).slice(0, 8).map(player => player.id), career.heroId];
  const event = { ...career.tournaments[0], drawSize: 8, qualificationCapacity: 0, entryFee: 0,
    applications: ids, heroEntered: true };
  const random = core.createRandom(32);
  const admitted = operations.admitTournament(event, career.players, ids, random);
  const draw = operations.createMainDraw(admitted.tournament, random);
  assert.ok(draw.waitlist.includes(career.heroId));
  const before = { ...career, absoluteDay: event.registrationCloseDay, players: admitted.players,
    randomState: random.getState(), tournaments: [draw] };
  const after = core.setTournamentEntry(before, event.id, false);
  assert.deepEqual(after.tournaments[0].rounds, draw.rounds);
  assert.deepEqual(after.tournaments[0].seeds, draw.seeds);
  assert.equal(after.randomState, before.randomState);
  assert.ok(!after.tournaments[0].waitlist.includes(career.heroId));
});

test('withdrawing after admission refunds the fee and promotes the best affordable waitlisted applicant', () => {
  let career = core.createCareer(hero, 19);
  const event = career.tournaments.find(item => item.tier === 'Diamond');
  while (career.absoluteDay < event.registrationOpenDay) career = core.advanceDay(career);
  const ids = career.players.slice(0, event.drawSize + event.qualificationCapacity + 4).map(player => player.id);
  career = { ...career, players: career.players.map(player => ({ ...player, initialRankingPoints: player.id === career.heroId ? 100 : 1, balance: 1000 })),
    tournaments: career.tournaments.map(item => item.id === event.id ? { ...item, applications: ids, heroEntered: true } : item) };
  while (career.absoluteDay < event.registrationCloseDay) career = core.advanceDay(career);
  const admitted = career.tournaments.find(item => item.id === event.id);
  assert.ok(admitted.entrants.includes(career.heroId));
  const replacement = admitted.waitlist[0];
  assert.ok(replacement);
  const heroBalance = career.players.find(player => player.id === career.heroId).balance;
  const replacementBalance = career.players.find(player => player.id === replacement).balance;
  const withdrawn = core.setTournamentEntry(career, event.id, false);
  const updated = withdrawn.tournaments.find(item => item.id === event.id);
  assert.ok(!updated.entrants.includes(career.heroId));
  assert.ok(updated.entrants.includes(replacement));
  assert.ok(!updated.seeds.includes(career.heroId));
  assert.ok(!updated.rounds.flat().some(match => match.player1Id === career.heroId || match.player2Id === career.heroId));
  const representatives = updated.qualificationDraw.map(path => updated.admissionRanking.find(id => path.includes(id)));
  const expectedMainDraw = [...updated.directEntrants, ...representatives];
  assert.deepEqual(new Set(updated.seeds), new Set(expectedMainDraw));
  assert.deepEqual(new Set(updated.rounds[0].flatMap(match => [match.player1Id, match.player2Id]).filter(Boolean)), new Set(expectedMainDraw));
  assert.equal(withdrawn.players.find(player => player.id === career.heroId).balance, heroBalance + event.entryFee);
  assert.equal(withdrawn.players.find(player => player.id === replacement).balance, replacementBalance - event.entryFee);
  let continued = withdrawn;
  while (continued.absoluteDay < event.startDay) continued = core.advanceDay(continued);
  const started = continued.tournaments.find(item => item.id === event.id);
  assert.ok(!started.rounds.flat().some(match => match.player1Id === career.heroId || match.player2Id === career.heroId));
  assert.ok(started.qualificationPaths.every(path => path.length === 1 && started.seeds.includes(path[0])));
});

test('zero-balance hero can apply for and be admitted to the initial free event', () => {
  let career = core.createCareer(hero, 21);
  career = { ...career, players: career.players.map(player => player.id === career.heroId ? { ...player, balance: 0 } : player) };
  const event = career.tournaments.find(item => item.entryFee === 0 && item.registrationOpenDay <= career.absoluteDay);
  assert.ok(event);
  career = core.setTournamentEntry(career, event.id, true);
  while (career.absoluteDay < event.registrationCloseDay) career = core.advanceDay(career);
  assert.ok(career.tournaments.find(item => item.id === event.id).entrants.includes(career.heroId));
});

test('eliminated hero can apply to another still-open overlapping event', () => {
  let career;
  for (let seed = 1; seed <= 30; seed++) {
    let trial = core.createCareer(hero, seed);
    const first = trial.tournaments[0];
    trial = core.setTournamentEntry(trial, first.id, true);
    while (trial.absoluteDay < first.startDay) trial = core.advanceDay(trial);
    if (!core.hasActiveTournamentCommitment(trial.tournaments[0], trial.heroId)) { career = trial; break; }
  }
  assert.ok(career, 'sample contains a first-round elimination');
  const first = career.tournaments[0];
  const target = { ...career.tournaments[2], status: 'upcoming', registrationOpenDay: 1, registrationCloseDay: career.absoluteDay + 2,
    startDay: career.absoluteDay + 3, endDay: first.endDay + 2, applications: [] };
  career = { ...career, tournaments: career.tournaments.map(item => item.id === target.id ? target : item) };
  assert.equal(core.getTournamentEntryError(career, target.id), null);
  assert.ok(core.setTournamentEntry(career, target.id, true).tournaments.find(item => item.id === target.id).applications.includes(career.heroId));
});

test('career pays qualifying losers exactly once when event finishes', () => {
  let career = core.createCareer(hero, 81);
  const event = career.tournaments.find(item => item.tier === 'Diamond');
  while (career.absoluteDay < event.registrationCloseDay - 1) career = core.advanceDay(career);
  const applicants = career.players.slice(0, 70).map(player => player.id);
  career = { ...career, tournaments: career.tournaments.map(item => item.id === event.id
    ? { ...item, applications: applicants, heroEntered: true } : item) };
  while (career.absoluteDay < event.endDay) career = core.advanceDay(career);
  const finished = career.tournaments.find(item => item.id === event.id);
  assert.equal(finished.status, 'completed');
  const losers = finished.awards.filter(award => award.placement === 'qualifying');
  assert.ok(losers.length > 0);
  assert.ok(losers.every(award => award.points >= 0 && finished.prizeAwards[award.playerId] > 0));
  assert.equal(new Set(finished.awards.map(award => award.playerId)).size, finished.awards.length);
  const balances = career.players.map(player => player.balance);
  const after = core.advanceDay(career);
  assert.deepEqual(after.players.map(player => player.balance), balances);
});

test('64-player career event awards progressively more points and prize money for later rounds', () => {
  let career = core.createCareer(hero, 117);
  const event = career.tournaments.find(item => item.drawSize === 64);
  while (career.absoluteDay < event.registrationCloseDay - 1) career = core.advanceDay(career);
  const applicants = career.players.filter(player => !player.isHero && player.balance >= event.entryFee).slice(0, 64).map(player => player.id);
  career = { ...career, tournaments: career.tournaments.map(item => item.id === event.id ? { ...item, applications: applicants } : item) };
  while (career.absoluteDay < event.endDay) career = core.advanceDay(career);
  const finished = career.tournaments.find(item => item.id === event.id);
  assert.equal(finished.status, 'completed');
  const stages = ['firstRound', 'roundOf32', 'roundOf16', 'quarterfinalist', 'semifinalist', 'finalist', 'champion'];
  const representatives = stages.map(stage => finished.awards.find(award => award.placement === stage));
  assert.ok(representatives.every(Boolean), 'all main-draw stages have recorded finishes');
  for (let i = 1; i < representatives.length; i++) {
    assert.ok(representatives[i].points > representatives[i - 1].points, `${stages[i]} ranking points`);
    assert.ok(finished.prizeAwards[representatives[i].playerId] > finished.prizeAwards[representatives[i - 1].playerId], `${stages[i]} prize`);
  }
});

test('daily career advancement handles overlapping events, fees, prizes and deterministic resume', () => {
  let career = core.createCareer(hero, 2026);
  const first = career.tournaments[0];
  const overlapping = career.tournaments[1];
  assert.ok(first.startDay <= overlapping.endDay && overlapping.startDay <= first.endDay);
  assert.equal(first.entryFee, 0, 'a free event is available at career start');
  career = core.setTournamentEntry(career, first.id, true);
  assert.throws(() => core.setTournamentEntry(career, overlapping.id, true), /conflict/i);
  let resumed = JSON.parse(JSON.stringify(career));
  const beforeMoney = new Map(career.players.map(player => [player.id, player.balance]));
  for (let day = 2; day <= Math.max(first.endDay, overlapping.endDay) + 1; day++) {
    career = core.advanceDay(career);
    assert.deepEqual(core.validateCareer(JSON.parse(JSON.stringify(career))), career, `valid save on day ${day}`);
    resumed = core.advanceDay(resumed);
    assert.deepEqual(career, resumed, 'saved RNG and event state reproduce daily transitions');
    resumed = JSON.parse(JSON.stringify(resumed));
  }
  const events = career.tournaments.slice(0, 2);
  for (const event of events) {
    if (event.status === 'cancelled') {
      assert.ok(event.entrants.length < 2, `${event.id} cancels only without a viable field`);
      assert.deepEqual(event.feesPaid, {});
      assert.deepEqual(event.prizeAwards, {});
      continue;
    }
    assert.equal(event.status, 'completed', `${event.id} completed`);
    assert.ok(event.championId);
    assert.ok(Object.keys(event.prizeAwards).length > 0);
    assert.ok(Object.values(event.prizeAwards).reduce((sum, amount) => sum + amount, 0) <= event.prizePool);
    for (const id of event.entrants) {
      const after = career.players.find(player => player.id === id).balance;
      assert.equal(after, beforeMoney.get(id) - event.feesPaid[id] + event.prizeAwards[id]);
    }
  }
  assert.ok(events.some(event => event.status === 'completed'));
  assert.ok(!events[0].entrants.some(id => events[1].entrants.includes(id)), 'a player cannot enter both overlapping events');
});

test('save validation rejects broken balances, applications and historical match data', () => {
  let career = core.createCareer(hero, 2026);
  career = core.setTournamentEntry(career, career.tournaments[0].id, true);
  while (career.absoluteDay < career.tournaments[0].endDay) career = core.advanceDay(career);
  const clone = () => JSON.parse(JSON.stringify(career));
  const badBalance = clone(); badBalance.players[0].balance = -1;
  const badApplicant = clone(); badApplicant.tournaments[0].applications.push('missing-player');
  const badResult = clone(); badResult.tournaments[0].rounds[0].find(match => match.games.length).games[0].points.pop();
  for (const bad of [badBalance, badApplicant, badResult]) assert.throws(() => core.validateCareer(bad));
});

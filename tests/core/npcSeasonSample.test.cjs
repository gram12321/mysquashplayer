// Run with: node --test tests/core/npcSeasonSample.test.cjs
const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  module._compile(result.outputText, filename);
};
const core = require('../../game/core/index.ts');
const { NPC_SIGNUP_DAILY_CAP } = require('../../game/core/tournaments/TournamentConstants.ts');

const hero = { name: 'Test Hero', country: 'Denmark', hometown: 'Copenhagen', age: 20,
  skills: { technical: 0.5, physical: 0.5, mental: 0.5 } };
const sampleSeeds = [123, 456, 789];

function runSeasonSignupSample(seed) {
  let career = core.createCareer(hero, seed);
  const finalRegistrationDay = Math.max(...career.tournaments.map(tournament => tournament.registrationCloseDay));
  const signups = [];

  while (career.absoluteDay < finalRegistrationDay) {
    const previous = career;
    const ranks = new Map(core.getRankings(previous).map((entry, index) => [entry.player.id, index + 1]));
    const balances = new Map(previous.players.map(player => [player.id, player.balance]));
    career = core.advanceDay(previous);

    for (const tournament of career.tournaments) {
      const previousApplications = new Set(previous.tournaments.find(item => item.id === tournament.id)?.applications ?? []);
      for (const playerId of tournament.applications) {
        if (previousApplications.has(playerId) || playerId === career.heroId) continue;
        signups.push({
          playerId,
          tier: tournament.tier,
          tournamentId: tournament.id,
          absoluteDay: tournament.applicationDays[playerId],
          entryFee: tournament.entryFee,
          balanceAtSignup: balances.get(playerId),
          rankPercentile: (ranks.get(playerId) - 1) / (previous.players.length - 1),
        });
      }
    }
  }

  return { career, signups };
}

test('seeded season samples validate NPC signup limits and tier/rank distributions', () => {
  const samples = sampleSeeds.map(runSeasonSignupSample);
  const allTiers = [...new Set(core.createSeason(1).map(tournament => tournament.tier))];
  const countsByTier = new Map(allTiers.map(tier => [tier, 0]));
  const ranksByTier = new Map(allTiers.map(tier => [tier, []]));

  for (const { career, signups: seasonSignups } of samples) {
    const players = new Map(career.players.map(player => [player.id, player]));
    const events = new Map(career.tournaments.map(tournament => [tournament.id, tournament]));
    const dailyCounts = new Map();

    for (const signup of seasonSignups) {
      const tournament = events.get(signup.tournamentId);
      assert.ok(tournament);
      assert.ok(players.has(signup.playerId) && !players.get(signup.playerId).isHero);
      assert.ok(signup.absoluteDay >= tournament.registrationOpenDay);
      assert.ok(signup.absoluteDay <= tournament.registrationCloseDay);
      assert.ok(signup.balanceAtSignup >= signup.entryFee);
      countsByTier.set(signup.tier, countsByTier.get(signup.tier) + 1);
      ranksByTier.get(signup.tier).push(signup.rankPercentile);

      const key = `${signup.tournamentId}:${signup.absoluteDay}`;
      dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
    }

    for (const tournament of career.tournaments) {
      assert.equal(new Set(tournament.applications).size, tournament.applications.length, `${tournament.id} has unique applications`);
    }
    for (const [key, count] of dailyCounts) {
      assert.ok(count <= NPC_SIGNUP_DAILY_CAP, `${key} exceeds the daily NPC signup cap`);
    }
  }

  for (const tier of allTiers) {
    assert.ok(countsByTier.get(tier) > 0, `the season sample should include NPC signups for ${tier}`);
  }

  const meanRankPercentile = tiers => {
    const values = tiers.flatMap(tier => ranksByTier.get(tier));
    assert.ok(values.length > 0);
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  };
  const eliteTiers = allTiers.filter(tier => ['Diamond', 'World Championships', 'Platinum'].includes(tier));
  const challengerTiers = allTiers.filter(tier => tier.startsWith('Challenger'));
  const middleTiers = allTiers.filter(tier => !eliteTiers.includes(tier) && !challengerTiers.includes(tier));
  const eliteRankPercentile = meanRankPercentile(eliteTiers);
  const middleRankPercentile = meanRankPercentile(middleTiers);
  const challengerRankPercentile = meanRankPercentile(challengerTiers);

  assert.ok(eliteRankPercentile < middleRankPercentile,
    `elite-tier applicants should rank higher on average (${eliteRankPercentile} vs ${middleRankPercentile})`);
  assert.ok(middleRankPercentile < challengerRankPercentile,
    `Challenger applicants should be lower-ranked on average (${middleRankPercentile} vs ${challengerRankPercentile})`);
});

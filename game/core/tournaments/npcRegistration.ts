import { createRandom } from '../random';
import type { Player } from '../players/PlayerTypes';
import { NPC_SIGNUP_MODEL, NPC_SIGNUP_NOISE, NPC_SIGNUP_OUTLOOK_THRESHOLDS, NPC_SIGNUP_THRESHOLD, NPC_SIGNUP_WEIGHTS } from './TournamentConstants';
import type { Tournament } from './TournamentTypes';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

function rankingStrength(rank: number, population: number): number {
  return population <= 1 ? 0.5 : clamp(1 - (rank - 1) / (population - 1));
}

export function npcCompetitiveFit(rank: number, tier: Tournament['tier'], population: number): number {
  if (!Number.isInteger(rank) || rank < 1 || rank > population) return 0;
  const strength = rankingStrength(rank, population);
  const band = NPC_SIGNUP_MODEL.tierBands[tier];
  return clamp(1 - Math.abs(strength - band.center) / band.width);
}

/** Score competitive fit first, with money, venue, field and condition as refinements. */
export function npcAttractiveness(player: Player, rank: number, rankedIds: readonly string[], tournament: Tournament): number {
  const strength = rankingStrength(rank, rankedIds.length);
  const tier = npcCompetitiveFit(rank, tournament.tier, rankedIds.length);
  const prize = tournament.prizePool / (tournament.prizePool + NPC_SIGNUP_MODEL.prizeScale[tournament.tier]);
  const fee = tournament.entryFee === 0 ? 1 : clamp(1 - tournament.entryFee / Math.max(1, player.balance * NPC_SIGNUP_MODEL.feeCashFraction));
  const home = player.country === tournament.country ? 1 : 0;
  const hometown = !!player.hometown && !!tournament.city && home === 1 && player.hometown === tournament.city ? 1 : 0;
  const entrantStrengths = tournament.applications.map(id => rankedIds.indexOf(id))
    .filter(index => index >= 0).sort((a, b) => a - b).slice(0, NPC_SIGNUP_MODEL.entrantLimit)
    .map(index => rankingStrength(index + 1, rankedIds.length));
  const fieldQuality = entrantStrengths.length
    ? entrantStrengths.reduce((sum, value) => sum + value, 0) / entrantStrengths.length : null;
  const field = fieldQuality === null ? 0.5 : clamp(0.5 + (strength - fieldQuality) * 2);
  const prestige = clamp(tournament.prestige / NPC_SIGNUP_MODEL.prestigeMaximum);
  const { energy, form, matchForm, morale } = player.condition;
  const condition = (energy + form + matchForm + morale) / 4;
  const hometownBonus = hometown * NPC_SIGNUP_MODEL.hometownBonus
    * (rank <= Math.ceil(rankedIds.length * 0.2) ? NPC_SIGNUP_MODEL.topRankHometownMultiplier : 1);
  return clamp(tier * NPC_SIGNUP_WEIGHTS.tier + prize * NPC_SIGNUP_WEIGHTS.prize + fee * NPC_SIGNUP_WEIGHTS.fee
    + home * NPC_SIGNUP_WEIGHTS.home + prestige * NPC_SIGNUP_WEIGHTS.prestige
    + field * NPC_SIGNUP_WEIGHTS.field + condition * NPC_SIGNUP_WEIGHTS.condition + hometownBonus);
}

/** Existing applications and active draws reserve a player's overlapping dates. */
export function hasActiveTournamentCommitment(tournament: Tournament, playerId: string): boolean {
  if (!tournament.applications.includes(playerId)) return false;
  if (tournament.status === 'upcoming') return true;
  if (tournament.status !== 'inProgress') return false;
  if (tournament.waitlist.includes(playerId)) return tournament.rounds.length === 0;
  if (!tournament.entrants.includes(playerId)) return false;
  const losses = [...tournament.qualifyingRounds.flat(), ...tournament.rounds.flat()].some(match =>
    match.winnerId !== null && match.winnerId !== playerId && (match.player1Id === playerId || match.player2Id === playerId));
  return !losses;
}

/** Eligibility is shared by daily signup decisions and the signup outlook. */
export function getNpcSignupOptions(player: Player, tournaments: readonly Tournament[], absoluteDay: number): Tournament[] {
  return tournaments.filter(tournament => tournament.status === 'upcoming'
    && absoluteDay >= tournament.registrationOpenDay && absoluteDay <= tournament.registrationCloseDay
    && !tournament.applications.includes(player.id) && player.balance >= tournament.entryFee
    && !tournaments.some(other => other.id !== tournament.id && hasActiveTournamentCommitment(other, player.id)
      && other.registrationCloseDay + 1 <= tournament.endDay && tournament.registrationCloseDay + 1 <= other.endDay));
}

function stableSeed(player: Player, tournament: Tournament): number {
  const value = `${player.id}:${player.initialRankingPoints ?? 0}:${tournament.id}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

/** A saved-player/event keyed roll adds small variation without rerolling on later days. */
export function npcSignupScore(player: Player, rank: number, rankedIds: readonly string[], tournament: Tournament): number {
  const adjustment = (createRandom(stableSeed(player, tournament)).next() * 2 - 1) * NPC_SIGNUP_NOISE;
  return clamp(npcAttractiveness(player, rank, rankedIds, tournament) + adjustment);
}

/** Choose one eligible event for a player, using the same stable score in the outlook. */
export function chooseNpcSignup(player: Player, rank: number, rankedIds: readonly string[], options: readonly Tournament[]) {
  const choices = options.map(tournament => ({
    tournament,
    score: npcSignupScore(player, rank, rankedIds, tournament),
  })).sort((a, b) => b.score - a.score
    || (a.tournament.id < b.tournament.id ? -1 : a.tournament.id > b.tournament.id ? 1 : 0));
  const choice = choices[0];
  return choice && choice.score >= NPC_SIGNUP_THRESHOLD ? choice : null;
}

/** Group currently eligible NPCs who prefer this event and clear the signup threshold. */
export function expectedNpcSignups(
  players: readonly Player[],
  rankedIds: readonly string[],
  tournament: Tournament,
  tournaments: readonly Tournament[],
  absoluteDay: number,
) {
  const groups: { player: Player; attractiveness: number }[][] = [[], [], [], []];
  for (const player of players) {
    if (player.isHero) continue;
    const rank = rankedIds.indexOf(player.id) + 1;
    if (rank === 0) continue;
    const options = getNpcSignupOptions(player, tournaments, absoluteDay);
    if (!options.some(option => option.id === tournament.id)) continue;
    const choice = chooseNpcSignup(player, rank, rankedIds, options);
    if (!choice || choice.tournament.id !== tournament.id) continue;
    const group = NPC_SIGNUP_OUTLOOK_THRESHOLDS.findIndex(threshold => choice.score >= threshold);
    if (group >= 0) groups[group].push({ player, attractiveness: choice.score });
  }
  for (const group of groups) {
    group.sort((a, b) => b.attractiveness - a.attractiveness || a.player.id.localeCompare(b.player.id));
  }
  return groups as [typeof groups[0], typeof groups[1], typeof groups[2], typeof groups[3]];
}

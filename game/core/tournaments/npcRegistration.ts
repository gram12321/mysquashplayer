import type { Player } from '../players/PlayerTypes';
import type { Tournament } from './TournamentTypes';
import { NPC_SIGNUP_MODEL, NPC_SIGNUP_WEIGHTS } from './TournamentConstants';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Provisional model based on rank fit, money, venue, event field and condition. */
export function npcAttractiveness(player: Player, rank: number, rankedIds: readonly string[], tournament: Tournament): number {
  const strength = 1 - (rank - 1) / Math.max(1, rankedIds.length - 1);
  const tier = tournament.tier === 'Platinum' ? clamp((strength - NPC_SIGNUP_MODEL.platinumThreshold) / (1 - NPC_SIGNUP_MODEL.platinumThreshold))
    : tournament.tier === 'Challenger' ? clamp((NPC_SIGNUP_MODEL.challengerThreshold - strength) / NPC_SIGNUP_MODEL.challengerThreshold)
    : clamp(1 - Math.abs(strength - NPC_SIGNUP_MODEL.tierCenters[tournament.tier]) / NPC_SIGNUP_MODEL.tierWidths[tournament.tier]);
  const prize = tournament.prizePool / (tournament.prizePool + NPC_SIGNUP_MODEL.prizeScale[tournament.tier]);
  const fee = tournament.entryFee === 0 ? 1 : clamp(1 - tournament.entryFee / Math.max(1, player.balance * NPC_SIGNUP_MODEL.feeCashFraction));
  const home = player.country === tournament.country ? 1 : 0;
  const entrantRanks = tournament.applications.map(id => rankedIds.indexOf(id)).filter(index => index >= 0).sort((a, b) => a - b).slice(0, NPC_SIGNUP_MODEL.entrantLimit);
  const base = clamp(tournament.prestige / NPC_SIGNUP_MODEL.prestigeMaximum);
  const quality = entrantRanks.length ? 1 - entrantRanks.reduce((sum, index) => sum + index, 0) / entrantRanks.length / Math.max(1, rankedIds.length - 1) : 0;
  const prestige = entrantRanks.length ? NPC_SIGNUP_MODEL.prestigeBaseWeight * base + NPC_SIGNUP_MODEL.prestigeRankWeight * quality : base;
  const condition = (player.condition.energy + player.condition.matchForm + player.condition.morale) / 3;
  return tier * NPC_SIGNUP_WEIGHTS.tier + prize * NPC_SIGNUP_WEIGHTS.prize + fee * NPC_SIGNUP_WEIGHTS.fee
    + home * NPC_SIGNUP_WEIGHTS.home + prestige * NPC_SIGNUP_WEIGHTS.prestige + condition * NPC_SIGNUP_WEIGHTS.condition;
}

import type { Player } from '../players/PlayerTypes';
import { fatiguePlayerForPoint, getConditionStrengthAdjustment } from '../players/playerOperations';
import type { RandomStream } from '../random';
import { GAMES_TO_WIN, HOME_ADVANTAGE, HOME_TOWN_ADVANTAGE, MAX_POINT_PROBABILITY, MIN_POINT_PROBABILITY, POINTS_TO_WIN_GAME, POINT_PROBABILITY_DIVISOR } from './MatchConstants';
import type { GameScore, Match } from './MatchTypes';

export function getGameWins(match: Match): { player1: number; player2: number } {
  return match.games.reduce((wins, game) => ({
    player1: wins.player1 + (game.player1 > game.player2 ? 1 : 0),
    player2: wins.player2 + (game.player2 > game.player1 ? 1 : 0),
  }), { player1: 0, player2: 0 });
}

type MatchVenue = { country: string; city: string } | string;

export function pointWinProbability(player1: Player, player2: Player, venue?: MatchVenue): number {
  const country = typeof venue === 'string' ? venue : venue?.country;
  const city = typeof venue === 'string' ? undefined : venue?.city;
  const strength = (player: Player) => {
    const values = [player.skills.technical, player.skills.physical, player.skills.mental];
    if (values.some(value => !Number.isFinite(value) || value < 0 || value > 1)) throw new Error('Invalid player skills.');
    return values.reduce((sum, value) => sum + value, 0) / values.length
      + getConditionStrengthAdjustment(player) + (country && player.country === country ? HOME_ADVANTAGE : 0)
      + (city && player.hometown === city ? HOME_TOWN_ADVANTAGE : 0);
  };
  return Math.max(MIN_POINT_PROBABILITY, Math.min(MAX_POINT_PROBABILITY,
    0.5 + (strength(player1) - strength(player2)) / POINT_PROBABILITY_DIVISOR));
}

export function simulateMatch(player1: Player, player2: Player, random: RandomStream, venue?: MatchVenue): { winnerId: string; games: GameScore[]; player1: Player; player2: Player; endEnergy: { player1: number; player2: number } } {
  if (player1.id === player2.id) throw new Error('A player cannot play against themselves.');
  const games: GameScore[] = [];
  let wins1 = 0;
  let wins2 = 0;
  while (wins1 < GAMES_TO_WIN && wins2 < GAMES_TO_WIN) {
    let score1 = 0;
    let score2 = 0;
    const points: (1 | 2)[] = [];
    while (Math.max(score1, score2) < POINTS_TO_WIN_GAME || Math.abs(score1 - score2) < 2) {
      if (random.next() < pointWinProbability(player1, player2, venue)) { score1++; points.push(1); } else { score2++; points.push(2); }
      player1 = fatiguePlayerForPoint(player1);
      player2 = fatiguePlayerForPoint(player2);
    }
    games.push({ player1: score1, player2: score2, points });
    if (score1 > score2) wins1++; else wins2++;
  }
  return { winnerId: wins1 === GAMES_TO_WIN ? player1.id : player2.id, games, player1, player2,
    endEnergy: { player1: player1.condition.energy, player2: player2.condition.energy } };
}

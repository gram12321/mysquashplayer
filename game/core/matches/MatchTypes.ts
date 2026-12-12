export interface GameScore { player1: number; player2: number; points: (1 | 2)[] }
export interface Match {
  id: string;
  round: number;
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  endEnergy: { player1: number; player2: number } | null;
  games: GameScore[];
}

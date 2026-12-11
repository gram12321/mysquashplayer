export interface GameScore { player1: number; player2: number }
export interface Match {
  id: string;
  round: number;
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  games: GameScore[];
}

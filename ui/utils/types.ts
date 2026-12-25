export type Commands = {
  busy: boolean;
  setTournamentEntry: (tournamentId: string, enterHero: boolean) => void;
  advanceDay: () => void;
  playFriendlyMatch: (opponentId: string) => Promise<void>;
};

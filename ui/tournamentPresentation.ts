import type { Match, Tournament } from '../game/core';

export type DrawParticipant =
  | { kind: 'player'; id: string }
  | { kind: 'qualifier' | 'bye' | 'pending' };

/** Resolve a main-draw slot for display without exposing provisional qualifiers. */
export function getMainDrawSlots(tournament: Tournament, roundIndex: number, matchIndex: number): DrawParticipant[][] {
  const participant = (id: string): DrawParticipant => {
    const pathIndex = tournament.qualificationDraw.findIndex(path =>
      tournament.admissionRanking.find(candidate => path.includes(candidate)) === id);
    if (pathIndex < 0) return { kind: 'player', id };
    const path = tournament.qualificationPaths[pathIndex];
    return path?.length === 1 ? { kind: 'player', id: path[0] } : { kind: 'qualifier' };
  };
  const candidates = (round: number, index: number, slot: 0 | 1): DrawParticipant[] => {
    const match = tournament.rounds[round]?.[index];
    if (!match) return [{ kind: 'pending' }];
    const id = slot === 0 ? match.player1Id : match.player2Id;
    if (id) return [participant(id)];
    if (round === 0) return [{ kind: 'bye' }];
    const feederIndex = index * 2 + slot;
    const feeder = tournament.rounds[round - 1]?.[feederIndex];
    if (!feeder) return [{ kind: 'pending' }];
    if (feeder.winnerId) return [participant(feeder.winnerId)];
    const possible = [...candidates(round - 1, feederIndex, 0), ...candidates(round - 1, feederIndex, 1)]
      .filter(item => item.kind !== 'bye');
    return possible.length ? possible : [{ kind: 'pending' }];
  };
  return [candidates(roundIndex, matchIndex, 0), candidates(roundIndex, matchIndex, 1)];
}

export function getMatchSlots(tournament: Tournament, match: Match): DrawParticipant[][] {
  const roundIndex = tournament.rounds.findIndex(round => round.some(item => item.id === match.id));
  if (roundIndex < 0) return [match.player1Id, match.player2Id].map(id => [id ? { kind: 'player', id } : { kind: 'pending' }]);
  return getMainDrawSlots(tournament, roundIndex, tournament.rounds[roundIndex].findIndex(item => item.id === match.id));
}

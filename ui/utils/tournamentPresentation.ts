import { chooseNpcSignup, getNpcSignupOptions, getRankings, type Career, type Match, type Tournament } from '../../game/core';
import { formatGameDate } from './formatting';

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

export function roundName(roundCount: number, index: number): string {
  const remaining = 2 ** (roundCount - index);
  return remaining === 2 ? 'Final' : remaining === 4 ? 'Semifinals' : remaining === 8 ? 'Quarterfinals' : `Round of ${remaining}`;
}


export function gameDay(day: number): string {
  return formatGameDate(day);
}


export function allMatches(tournament: Tournament): Match[] {
  return [...tournament.qualifyingRounds.flat(), ...tournament.rounds.flat()];
}


export function matchRoundName(tournament: Tournament, match: Match): string {
  const qualifyingIndex = tournament.qualifyingRounds.findIndex((round) => round.some((item) => item.id === match.id));
  return qualifyingIndex >= 0 ? `Qualifying round ${qualifyingIndex + 1}` : roundName(tournament.rounds.length, match.round - 1);
}

export const placementLabels: Record<string, string> = {
  champion: 'Champion', finalist: 'Finalist', semifinalist: 'Semifinalist',
  quarterfinalist: 'Quarterfinalist', roundOf16: 'Round of 16', roundOf32: 'Round of 32', firstRound: 'First round', qualifying: 'Qualifying',
};


export function playerName(career: Career, id: string | null): string {
  return id ? career.players.find((player) => player.id === id)?.name ?? 'Unknown player' : 'To be decided';
}


export function participantName(career: Career, participant: DrawParticipant): string {
  return participant.kind === 'player' ? playerName(career, participant.id)
    : participant.kind === 'qualifier' ? 'Qualifier' : participant.kind === 'bye' ? 'Bye' : 'To be decided';
}


export function slotName(career: Career, slot: DrawParticipant[]): string {
  return slot.map(participant => participantName(career, participant)).join(' or ');
}


export function getMyTournaments(career: Career, tab: 'current' | 'upcoming'): Tournament[] {
  return career.tournaments
    .filter((tournament) => tournament.heroEntered && tournament.status === (tab === 'current' ? 'inProgress' : 'upcoming'))
    .sort((a, b) => a.startDay - b.startDay);
}

/** Events the hero would choose according to the same model used for NPC signups. */
export function getHeroRelevantTournamentIds(career: Career): Set<string> {
  const hero = career.players.find((player) => player.id === career.heroId);
  if (!hero) return new Set();
  const rankings = getRankings(career).map((entry) => entry.player.id);
  const rank = rankings.indexOf(hero.id) + 1;
  const options = getNpcSignupOptions(hero, career.tournaments, career.absoluteDay);
  const choice = chooseNpcSignup(hero, rank, rankings, options);
  return new Set([
    ...(choice ? [choice.tournament.id] : []),
    ...career.tournaments.filter(tournament => tournament.applications.includes(hero.id)).map(tournament => tournament.id),
  ]);
}

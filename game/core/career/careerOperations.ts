import type { HeroInput } from '../players/PlayerTypes';
import { applyTournamentMorale, createPlayers, recoverPlayerForDay } from '../players/playerOperations';
import { createRandom } from '../random';
import { simulateMatch } from '../matches/matchSimulation';
import { getRankings } from '../rankings/rankingOperations';
import { NPC_SIGNUP_DAILY_CAP, NPC_SIGNUP_NOISE, NPC_SIGNUP_THRESHOLD, PRIZE_WEIGHTS } from '../tournaments/TournamentConstants';
import { admitTournament, createMainDraw, createSeason, playQualificationRound, playRound } from '../tournaments/tournamentOperations';
import { npcAttractiveness } from '../tournaments/npcRegistration';
import { createQualificationDraw, mainDrawCapacity, planQualification } from '../tournaments/qualificationOperations';
import type { Tournament } from '../tournaments/TournamentTypes';
import { DAYS_PER_WEEK, WEEKS_PER_SEASON } from './CareerConstants';
import type { Career, CareerNotification } from './CareerTypes';

export function playFriendlyMatch(career: Career, opponentId: string): Career {
  const hero = career.players.find(player => player.id === career.heroId);
  const opponent = career.players.find(player => player.id === opponentId);
  if (!hero || !opponent || opponent.isHero) throw new Error('Choose a valid opponent.');
  const random = createRandom(career.randomState);
  const result = simulateMatch(hero, opponent, random);
  const matchId = `friendly-${career.absoluteDay}-${career.friendlyMatches.length + 1}`;
  const match = { id: matchId, round: 1, player1Id: hero.id, player2Id: opponent.id, winnerId: result.winnerId,
    endEnergy: result.endEnergy, games: result.games, absoluteDay: career.absoluteDay };
  return { ...career, randomState: random.getState(), friendlyMatches: [...career.friendlyMatches, match], players: career.players.map(player =>
    player.id === hero.id ? result.player1 : player.id === opponent.id ? result.player2 : player) };
}

export function createCareer(input: HeroInput, seed: number): Career {
  const { players, randomState } = createPlayers(input, seed);
  return { players, randomState, heroId: 'hero', absoluteDay: 1, absoluteWeek: 1, season: 1, week: 1,
    dayOfWeek: 1, tournaments: createSeason(1), friendlyMatches: [], notifications: [] };
}

/** The draw day is followed by four consecutive match days. */
export function getTournamentDrawDay(tournament: Tournament): number {
  return tournament.registrationCloseDay;
}

/** Show the just-completed event on its final day before moving on to the next one. */
export function getNextTournament(career: Career): Tournament | null {
  return career.tournaments.filter(tournament => tournament.endDay >= career.absoluteDay).sort((a, b) => a.startDay - b.startDay)[0] ?? null;
}

/** An eliminated or rejected player may enter another event while it is open. */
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

/** Return the reason an application cannot be made, or null when it can. */
export function getTournamentEntryError(career: Career, tournamentId: string): string | null {
  const tournament = career.tournaments.find(item => item.id === tournamentId);
  if (!tournament || tournament.status !== 'upcoming' || career.absoluteDay < tournament.registrationOpenDay
    || career.absoluteDay >= tournament.registrationCloseDay) return 'Tournament entry is closed.';
  const hero = career.players.find(player => player.id === career.heroId);
  if (!hero || hero.balance < tournament.entryFee) return 'Insufficient funds for the entry fee.';
  if (career.tournaments.some(item => item.id !== tournament.id && hasActiveTournamentCommitment(item, career.heroId)
    && item.registrationCloseDay + 1 <= tournament.endDay && tournament.registrationCloseDay + 1 <= item.endDay)) return 'Dates conflict with another application.';
  return null;
}

export function getTournamentWithdrawalError(career: Career, tournamentId: string): string | null {
  const tournament = career.tournaments.find(item => item.id === tournamentId);
  if (!tournament || !tournament.applications.includes(career.heroId)) return 'No application to withdraw.';
  if (tournament.status === 'upcoming' && career.absoluteDay < tournament.registrationCloseDay) return null;
  if (tournament.status === 'inProgress' && career.absoluteDay === tournament.registrationCloseDay
    && tournament.qualifyingRounds.length === 0) return null;
  return 'Withdrawal is closed.';
}

export function setTournamentEntry(career: Career, tournamentId: string, enterHero: boolean): Career {
  if (typeof enterHero !== 'boolean') throw new Error('Choose whether to enter the tournament.');
  const tournament = career.tournaments.find(item => item.id === tournamentId);
  if (!enterHero && tournament?.status === 'inProgress' && career.absoluteDay === tournament.registrationCloseDay
    && tournament.qualifyingRounds.length === 0 && tournament.applications.includes(career.heroId)) {
    if (!tournament.entrants.includes(career.heroId)) {
      return { ...career, tournaments: career.tournaments.map(item => item.id === tournamentId ? { ...item, heroEntered: false,
        applications: item.applications.filter(id => id !== career.heroId),
        applicationDays: Object.fromEntries(Object.entries(item.applicationDays).filter(([id]) => id !== career.heroId)),
        waitlist: item.waitlist.filter(id => id !== career.heroId) } : item) };
    }
    let remaining = tournament.entrants.filter(id => id !== career.heroId);
    let waitlist = tournament.waitlist.filter(id => id !== career.heroId);
    const replacement = waitlist.find(id => (career.players.find(player => player.id === id)?.balance ?? -1) >= tournament.entryFee);
    if (tournament.entrants.includes(career.heroId) && replacement) {
      remaining = tournament.admissionRanking.filter(id => remaining.includes(id) || id === replacement);
      waitlist = waitlist.filter(id => id !== replacement);
    }
    const feesPaid = { ...tournament.feesPaid }; delete feesPaid[career.heroId];
    if (replacement && tournament.entrants.includes(career.heroId)) feesPaid[replacement] = tournament.entryFee;
    if (remaining.length < 2) {
      return { ...career, players: career.players.map(player => ({ ...player, balance: player.balance + (tournament.feesPaid[player.id] ?? 0) })),
        tournaments: career.tournaments.map(item => item.id === tournamentId ? { ...item, status: 'cancelled', heroEntered: false,
          applications: item.applications.filter(id => id !== career.heroId), applicationDays: Object.fromEntries(Object.entries(item.applicationDays).filter(([id]) => id !== career.heroId)), entrants: [], directEntrants: [], qualifyingEntrants: [],
          qualificationDraw: [], qualificationPaths: [], seeds: [], rounds: [], feesPaid: {}, waitlist: [] } : item) };
    }
    const plan = planQualification(remaining, mainDrawCapacity(tournament.drawSize), 4);
    const random = createRandom(career.randomState);
    const qualificationDraw = createQualificationDraw(plan, tournament.admissionRanking, random);
    const updated = createMainDraw({ ...tournament, heroEntered: false, applications: tournament.applications.filter(id => id !== career.heroId), applicationDays: Object.fromEntries(Object.entries(tournament.applicationDays).filter(([id]) => id !== career.heroId)),
      entrants: remaining, directEntrants: plan.directEntrants, qualifyingEntrants: plan.paths.flatMap(path => path.entrants),
      qualificationDraw, qualificationPaths: qualificationDraw.map(path => path.filter((id): id is string => id !== null)), seeds: [], rounds: [], feesPaid, waitlist }, random);
    return { ...career, players: career.players.map(player => player.id === career.heroId
      ? { ...player, balance: player.balance + (tournament.feesPaid[player.id] ?? 0) }
      : player.id === replacement && tournament.entrants.includes(career.heroId)
        ? { ...player, balance: player.balance - tournament.entryFee } : player),
      randomState: random.getState(), tournaments: career.tournaments.map(item => item.id === tournamentId ? updated : item) };
  }
  if (!tournament || tournament.status !== 'upcoming' || career.absoluteDay >= getTournamentDrawDay(tournament)) {
    throw new Error('Tournament entry is closed.');
  }
  if (enterHero) {
    const error = getTournamentEntryError(career, tournamentId);
    if (error) throw new Error(error);
  }
  return { ...career, tournaments: career.tournaments.map(item => item.id === tournamentId
    ? { ...item, heroEntered: enterHero, applications: enterHero
      ? [...item.applications.filter(id => id !== career.heroId), career.heroId]
      : item.applications.filter(id => id !== career.heroId), applicationDays: enterHero
      ? { ...item.applicationDays, [career.heroId]: career.absoluteDay }
      : Object.fromEntries(Object.entries(item.applicationDays).filter(([id]) => id !== career.heroId)) } : item) };
}

function notification(type: CareerNotification['type'], day: number, tournamentId: string, matchId: string | null = null): CareerNotification {
  return { id: `${type}:${matchId ?? tournamentId}`, type, absoluteDay: day, tournamentId, matchId, read: false };
}

/** Advance exactly one in-game day, resolving scheduled events in chronological order. */
export function advanceDay(career: Career): Career {
  const absoluteDay = career.absoluteDay + 1;
  const absoluteWeek = Math.floor((absoluteDay - 1) / DAYS_PER_WEEK) + 1;
  const season = Math.floor((absoluteWeek - 1) / WEEKS_PER_SEASON) + 1;
  const week = ((absoluteWeek - 1) % WEEKS_PER_SEASON) + 1;
  const dayOfWeek = ((absoluteDay - 1) % DAYS_PER_WEEK) + 1;
  const newSeason = season !== career.season;
  let next: Career = { ...career, absoluteDay, absoluteWeek, season, week, dayOfWeek,
    players: career.players.map(player => { const recovered = recoverPlayerForDay(player); return newSeason ? { ...recovered, age: recovered.age + 1 } : recovered; }),
    tournaments: newSeason ? [...career.tournaments, ...createSeason(season)] : career.tournaments };
  const random = createRandom(next.randomState);
  const ranking = getRankings(next).map(entry => entry.player.id);
  const messages: CareerNotification[] = [];
  let tournaments = next.tournaments.map(item => ({ ...item, applications: [...item.applications], applicationDays: { ...item.applicationDays } }));
  const signups = new Map<string, number>();
  // NPCs evaluate competing options together, avoiding tournament-list ordering bias.
  for (const id of ranking) {
    const player = next.players.find(item => item.id === id);
    if (!player || player.isHero) continue;
    const options = tournaments.filter(t => t.status === 'upcoming' && absoluteDay >= t.registrationOpenDay
      && absoluteDay <= t.registrationCloseDay && player.balance >= t.entryFee && !t.applications.includes(id)
      && (signups.get(t.id) ?? 0) < NPC_SIGNUP_DAILY_CAP
      && !tournaments.some(other => other.id !== t.id && hasActiveTournamentCommitment(other, id)
        && other.registrationCloseDay + 1 <= t.endDay && t.registrationCloseDay + 1 <= other.endDay));
    const choices = options.map(t => ({ tournament: t, score: npcAttractiveness(player, ranking.indexOf(id) + 1, ranking, t)
      + (random.next() * 2 - 1) * NPC_SIGNUP_NOISE })).sort((a, b) => b.score - a.score || (a.tournament.id < b.tournament.id ? -1 : a.tournament.id > b.tournament.id ? 1 : 0));
    const choice = choices[0];
    if (choice && choice.score >= NPC_SIGNUP_THRESHOLD) {
      choice.tournament.applications.push(id);
      choice.tournament.applicationDays[id] = absoluteDay;
      signups.set(choice.tournament.id, (signups.get(choice.tournament.id) ?? 0) + 1);
    }
  }
  for (const scheduled of tournaments) {
    let tournament = scheduled;
    if (absoluteDay === tournament.registrationCloseDay && tournament.status === 'upcoming') {
      const admitted = admitTournament(tournament, next.players, ranking, random);
      tournament = admitted.tournament;
      if (tournament.status === 'inProgress') tournament = createMainDraw(tournament, random);
      next = { ...next, players: admitted.players };
      if (tournament.heroEntered === null) messages.push(notification('missedEntry', absoluteDay, tournament.id));
      else if (tournament.heroEntered && tournament.status === 'cancelled') messages.push(notification('cancelled', absoluteDay, tournament.id));
      else if (tournament.heroEntered && tournament.entrants.includes(next.heroId)) {
        messages.push(notification('admitted', absoluteDay, tournament.id));
        if (tournament.entryFee > 0) messages.push(notification('fee', absoluteDay, tournament.id));
      } else if (tournament.heroEntered) messages.push(notification(tournament.waitlist.includes(next.heroId) ? 'waitlisted' : 'rejected', absoluteDay, tournament.id));
    }
    if (tournament.status === 'inProgress' && absoluteDay > tournament.registrationCloseDay && absoluteDay < tournament.startDay
      && tournament.qualificationPaths.some(path => path.length > 1)) {
      const qualified = playQualificationRound(tournament, next.players, random);
      tournament = qualified.tournament; next = { ...next, players: qualified.players };
      const heroMatch = tournament.qualifyingRounds.at(-1)?.find(match => match.player1Id === next.heroId || match.player2Id === next.heroId);
      if (heroMatch) messages.push(notification('heroMatch', absoluteDay, tournament.id, heroMatch.id));
    }
    if (tournament.status === 'inProgress' && absoluteDay === tournament.startDay) {
      if (tournament.waitlist.includes(next.heroId)) messages.push(notification('rejected', absoluteDay, tournament.id));
      tournament = createMainDraw(tournament, random);
      messages.push(notification('draw', absoluteDay, tournament.id));
    }
    if (tournament.status === 'inProgress' && tournament.rounds.length && tournament.roundDays.includes(absoluteDay)) {
      const index = tournament.rounds.findIndex(round => round.some(match => match.winnerId === null));
      if (index >= 0) {
        const result = playRound(tournament, next.players, random);
        tournament = result.tournament; next = { ...next, players: result.players };
        const heroMatch = tournament.rounds[index].find(match => match.games.length > 0 && (match.player1Id === next.heroId || match.player2Id === next.heroId));
        if (heroMatch) messages.push(notification('heroMatch', absoluteDay, tournament.id, heroMatch.id));
        if (tournament.status === 'completed') {
          tournament = { ...tournament, awards: tournament.awards.map(award => ({ ...award, absoluteWeek })) };
          const total = tournament.awards.reduce((sum, award) => sum + PRIZE_WEIGHTS[award.placement], 0);
          const prizeAwards = Object.fromEntries(tournament.awards.map(award => [award.playerId, Math.floor(tournament.prizePool * PRIZE_WEIGHTS[award.placement] / total)]));
          tournament = { ...tournament, prizeAwards };
          next = { ...next, players: next.players.map(player => {
            const award = tournament.awards.find(item => item.playerId === player.id);
            if (!award) return player;
            const seed = tournament.seeds.indexOf(player.id) + 1;
            const rewarded = { ...player, balance: player.balance + (prizeAwards[player.id] ?? 0) };
            return seed ? applyTournamentMorale(rewarded, seed, award.placement, 2 ** tournament.rounds.length) : rewarded;
          }) };
          messages.push(notification('tournamentComplete', absoluteDay, tournament.id));
          if (prizeAwards[next.heroId] !== undefined) messages.push(notification('prize', absoluteDay, tournament.id));
        }
      }
    }
    tournaments = tournaments.map(item => item.id === tournament.id ? tournament : item);
  }
  next = { ...next, randomState: random.getState(), notifications: [...next.notifications, ...messages], tournaments };
  return next;
}

export function markNotificationRead(career: Career, id: string): Career {
  if (!career.notifications.some(item => item.id === id)) throw new Error('Notification not found.');
  return { ...career, notifications: career.notifications.map(item => item.id === id ? { ...item, read: true } : item) };
}

export function markAllNotificationsRead(career: Career): Career {
  return { ...career, notifications: career.notifications.map(item => ({ ...item, read: true })) };
}

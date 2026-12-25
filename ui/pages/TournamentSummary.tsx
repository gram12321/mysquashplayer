import { Pressable, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { CONDITION } from '../../game/core/players/PlayerConstants';
import { getConditionStrengthAdjustment, getGameWins, getTournamentEntryError, getTournamentWithdrawalError, type Career, type Tournament } from '../../game/core';
import { colors, styles, localStyles as local } from '../theme/styles';
import { conditionLabel, statColor } from '../utils/statPresentation';
import { formatMoney } from '../utils/formatting';
import { getMatchSlots, type DrawParticipant } from '../utils/tournamentPresentation';
import type { Commands } from '../utils/types';
import { gameDay, matchRoundName, playerName, roundName, slotName } from '../utils/tournamentPresentation';

export function Condition({ player, compact = false }: { player: import('../../game/core').Player; compact?: boolean }) {
  const adjustment = Math.round(getConditionStrengthAdjustment(player) * 1000) / 10;
  const values = [{ key: 'energy', label: 'Energy', value: player.condition.energy }, { key: 'form', label: 'Form', value: player.condition.form }, { key: 'matchForm', label: 'Match form', value: player.condition.matchForm }, { key: 'morale', label: 'Morale', value: player.condition.morale }] as const;
  return <View style={styles.card}><Text style={styles.sectionTitle}>{compact ? 'Your condition' : 'Condition'}</Text><Text style={styles.muted}>Higher is better. These values affect match performance.</Text><Text style={styles.body}>Current match strength: {adjustment > 0 ? '+' : ''}{adjustment} from condition</Text>{values.map(({ key, label, value }) => <View key={label} style={local.conditionRow}><View style={styles.between}><Text style={styles.value}>{label}</Text><Text style={[styles.value, { color: statColor(value) }]}>{conditionLabel(key, value)} · {Math.round(value * 100)}</Text></View></View>)}</View>;
}

export function LatestResults({ career, tournament, onMatch }: { career: Career; tournament: Tournament; onMatch: (matchId: string) => void }) {
  const match = [...tournament.qualifyingRounds, ...tournament.rounds].flat().reverse().find(item => item.games.length && (item.player1Id === career.heroId || item.player2Id === career.heroId));
  if (!match) return null;
  const wins = getGameWins(match), first = match.player1Id === career.heroId;
  return <Pressable onPress={() => onMatch(match.id)} accessibilityRole="button" accessibilityLabel="Open latest match report" style={local.result}><Text style={styles.eyebrow}>Your latest match · {match.winnerId === career.heroId ? 'Win' : 'Loss'}</Text><Text style={styles.statValue}>{first ? wins.player1 : wins.player2}–{first ? wins.player2 : wins.player1}</Text><Text style={styles.muted}>vs {playerName(career, first ? match.player2Id : match.player1Id)}</Text></Pressable>;
}

export function NextRound({ career, tournament }: { career: Career; tournament: Tournament }) {
  if (tournament.status !== 'inProgress') return null;
  const rounds = [...tournament.qualifyingRounds, ...tournament.rounds];
  const index = rounds.findIndex(round => round.some(match => match.winnerId === null));
  const match = index < 0 ? undefined : rounds[index].find(item => getMatchSlots(tournament, item).some(slot => slot.some(p => p.kind === 'player' && p.id === career.heroId)));
  const opponent = match && getMatchSlots(tournament, match).find(slot => !slot.some(p => p.kind === 'player' && p.id === career.heroId));
  if (index < 0) return null;
  return <View style={local.result}><Text style={styles.eyebrow}>Next round</Text><Text style={styles.value}>{index < tournament.qualifyingRounds.length ? `Qualifying round ${index + 1}` : roundName(tournament.rounds.length, index - tournament.qualifyingRounds.length)}</Text>{opponent && <Text style={styles.muted}>Your opponent: {slotName(career, opponent)}</Text>}</View>;
}

export function TournamentActions({ career, tournament, commands }: { career: Career; tournament: Tournament; commands: Commands }) {
  const entered = tournament.heroEntered === true;
  if (tournament.status !== 'upcoming' && !(entered && tournament.status === 'inProgress')) return null;
  const error = entered ? getTournamentWithdrawalError(career, tournament.id) : getTournamentEntryError(career, tournament.id);
  return <View style={styles.list}><Text style={styles.muted}>{entered ? 'Application submitted. Admission is decided after registration closes.' : `Registration closes ${gameDay(tournament.registrationCloseDay)}. Entry fee ${formatMoney(tournament.entryFee)} is charged if accepted.`}</Text>{error && <Text style={styles.muted}>{error}</Text>}<Button mode={entered ? 'outlined' : 'contained'} style={styles.button} contentStyle={styles.buttonContent} buttonColor={entered ? undefined : colors.accent} disabled={commands.busy || !!error} onPress={() => commands.setTournamentEntry(tournament.id, !entered)}>{entered ? 'Withdraw application' : 'Apply to enter'}</Button></View>;
}

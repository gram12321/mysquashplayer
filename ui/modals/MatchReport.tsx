import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import { getGameWins, type Career, type Match, type Tournament } from '../../game/core';
import { styles } from '../theme/styles';
import { matchReportStyles as local } from '../theme/styles';
import { getMatchSlots, type DrawParticipant } from '../utils/tournamentPresentation';

function playerName(career: Career, id: string | null): string {
  return id ? career.players.find(player => player.id === id)?.name ?? 'Unknown player' : 'To be decided';
}

function participantName(career: Career, participant: DrawParticipant): string {
  return participant.kind === 'player' ? playerName(career, participant.id)
    : participant.kind === 'qualifier' ? 'Qualifier' : participant.kind === 'bye' ? 'Bye' : 'To be decided';
}

function slotName(career: Career, slot: DrawParticipant[]): string {
  return slot.map(participant => participantName(career, participant)).join(' or ');
}

function roundName(roundCount: number, index: number): string {
  const remaining = 2 ** (roundCount - index);
  return remaining === 2 ? 'Final' : remaining === 4 ? 'Semifinals' : remaining === 8 ? 'Quarterfinals' : `Round of ${remaining}`;
}

function matchRoundName(tournament: Tournament, match: Match): string {
  const qualifyingIndex = tournament.qualifyingRounds.findIndex(round => round.some(item => item.id === match.id));
  return qualifyingIndex >= 0 ? `Qualifying round ${qualifyingIndex + 1}` : roundName(tournament.rounds.length, match.round - 1);
}

export function MatchReport({ career, tournament, match, onDismiss, onPlayer, subtitle }: {
  career: Career;
  tournament?: Tournament;
  match: Match | null;
  onDismiss: () => void;
  onPlayer: (id: string) => void;
  subtitle?: string;
}) {
  const { height } = useWindowDimensions();
  const [expanded, setExpanded] = useState<{ matchId: string; games: number[] } | null>(null);
  if (!match) return null;
  const wins = getGameWins(match);
  const slots: DrawParticipant[][] = tournament ? getMatchSlots(tournament, match)
    : [[{ kind: 'player', id: match.player1Id! }], [{ kind: 'player', id: match.player2Id! }]];
  return <Portal><Dialog visible onDismiss={onDismiss} style={local.reportDialog}>
    <Dialog.Title>Match report</Dialog.Title>
    <Dialog.Content><ScrollView style={{ maxHeight: height * 0.6 }}>
      <Text style={styles.muted}>{subtitle ?? (tournament ? `${tournament.name} · ${matchRoundName(tournament, match)}` : 'Friendly match')}</Text>
      <View style={local.reportSection}>
        <Text style={styles.eyebrow}>{match.winnerId ? 'Final result' : 'Upcoming match'}</Text>
        {slots.map((slot, index) => {
          const id = slot.length === 1 && slot[0].kind === 'player' ? slot[0].id : null;
          const winner = id !== null && match.winnerId === id;
          const name = slotName(career, slot);
          return <Pressable key={index} disabled={!id} accessibilityRole="button" accessibilityLabel={id ? `View ${playerName(career, id)}` : name} onPress={() => { if (id) { onDismiss(); onPlayer(id); } }} style={[local.dialogPlayer, winner && local.matchWinner]}>
            <View style={styles.grow}><Text style={[styles.value, winner && styles.winner]}>{name}{id && tournament && career.players.find(player => player.id === id)?.country === tournament.country ? ' · Home' : ''}</Text><Text style={styles.muted}>{winner ? 'Match winner' : id ? 'View player ›' : 'Awaiting player'}{match.endEnergy ? ` · End energy ${Math.round((index === 0 ? match.endEnergy.player1 : match.endEnergy.player2) * 100)}%` : ''}</Text></View>
            {match.winnerId && <Text style={[styles.statValue, winner && styles.winner]}>{index === 0 ? wins.player1 : wins.player2}</Text>}
          </Pressable>;
        })}
      </View>
      {match.games.length > 0 ? <View style={local.reportSection}>
        <Text style={styles.eyebrow}>Game scores</Text>
        <View style={local.gameScores}>{match.games.map((game, index) => {
          const winner = game.player1 > game.player2 ? 1 : 2;
          return <View key={index} style={[local.gameScore, winner === 1 ? local.player1Tint : local.player2Tint]}><Text style={styles.muted}>Game {index + 1}</Text><Text style={styles.value}>{game.player1}–{game.player2}</Text><Text style={[local.pointWinner, winner === 1 ? local.player1Text : local.player2Text]}>{playerName(career, winner === 1 ? match.player1Id : match.player2Id)} wins game</Text></View>;
        })}</View>
        <Text style={styles.eyebrow}>Point by point</Text>
        {match.games.map((game, index) => {
          const isExpanded = expanded?.matchId === match.id && expanded.games.includes(index);
          let player1 = 0;
          let player2 = 0;
          const points = game.points.map((winner, pointIndex) => {
            if (winner === 1) player1++; else player2++;
            return { winner, pointIndex, player1, player2 };
          });
          return <View key={index} style={local.pointGame}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isExpanded }} accessibilityLabel={`Game ${index + 1}, ${game.player1} to ${game.player2}, point breakdown`} onPress={() => setExpanded(current => {
              const games = current?.matchId === match.id ? current.games : [];
              return { matchId: match.id, games: games.includes(index) ? games.filter(item => item !== index) : [...games, index] };
            })} style={local.pointToggle}>
              <Text style={styles.value}>Game {index + 1} · {game.player1}–{game.player2}</Text>
              <Text style={[local.pointWinner, game.player1 > game.player2 ? local.player1Text : local.player2Text]}>{playerName(career, game.player1 > game.player2 ? match.player1Id : match.player2Id)} wins game</Text>
            </Pressable>
            {isExpanded && <View style={local.pointGrid} accessibilityLabel={`Game ${index + 1} point scores`}>
              {points.map(point => <View key={point.pointIndex} style={[local.pointCell, point.winner === 1 ? local.player1Tint : local.player2Tint]} accessible accessibilityLabel={`Point ${point.pointIndex + 1}, ${playerName(career, point.winner === 1 ? match.player1Id : match.player2Id)} won the ball, score ${point.player1} to ${point.player2}`}>
                <Text style={local.pointNumber}>{point.pointIndex + 1}</Text><Text style={local.pointScore}>{point.player1}–{point.player2}</Text>
              </View>)}
            </View>}
          </View>;
        })}
      </View> : <Text style={local.reportSection}>{match.winnerId ? 'Bye: the player advances without playing a match.' : 'This match has not been played.'}</Text>}
    </ScrollView></Dialog.Content>
    <Dialog.Actions><Button onPress={onDismiss}>Close</Button></Dialog.Actions>
  </Dialog></Portal>;
}



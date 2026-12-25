import { StatusBadge } from '../components/StatusBadge';
import { Condition, LatestResults, NextRound, TournamentActions } from './TournamentSummary';
import type { Commands } from '../utils/types';
import { allMatches, gameDay, placementLabels, playerName } from '../utils/tournamentPresentation';
import { localStyles as local } from '../theme/styles';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';
import { getNextTournament, getRankings, type Career } from '../../game/core';
import { colors, styles } from '../theme/styles';
import { formatMoney, formatGameDate } from '../utils/formatting';
import { MatchReport } from '../modals/MatchReport';

export function HomeView({ career, commands, onTournament, onPlayer, onInbox }: {
  career: Career; commands: Commands; onTournament: (id: string, matchId?: string) => void; onPlayer: (id: string) => void; onInbox?: () => void;
}) {
  const [friendlyVisible, setFriendlyVisible] = useState(false);
  const [opponentId, setOpponentId] = useState('');
  const [friendlyResult, setFriendlyResult] = useState<Career['friendlyMatches'][number] | null>(null);
  const [friendlyResultPending, setFriendlyResultPending] = useState(false);
  useEffect(() => {
    if (!friendlyResultPending) return;
    setFriendlyResult(career.friendlyMatches.at(-1) ?? null);
    setFriendlyResultPending(false);
  }, [career, friendlyResultPending]);
  const current = getNextTournament(career);
  const hero = career.players.find((player) => player.id === career.heroId);
  const rank = getRankings(career).find((entry) => entry.player.id === career.heroId);
  if (!hero) return <Text style={styles.muted}>Career information is unavailable.</Text>;
  const heroAward = current?.awards.find((award) => award.playerId === career.heroId);
  const unread = career.notifications.filter((notification) => !notification.read).reverse();
  return <View style={styles.list}>
    <View style={styles.intro}>
      <Text style={styles.eyebrow}>{formatGameDate(career.absoluteDay)}</Text>
      <Text style={styles.title}>Your tour, {hero.name}</Text>
      <Pressable onPress={() => onPlayer(hero.id)} accessibilityRole="button" accessibilityLabel={`View ${hero.name}'s profile`} style={local.heroStrip}>
        <View style={styles.grow}><Text style={styles.value}>{hero.name}</Text><Text style={styles.muted}>{hero.country} · {rank?.points ?? 0} ranking points · {formatMoney(hero.balance)}</Text></View>
        <Text style={styles.statValue}>#{rank?.rank ?? '–'}</Text>
      </Pressable>
    </View>
    <Button mode="contained" icon="tennis" buttonColor={colors.accent} textColor={colors.background} disabled={commands.busy} onPress={() => setFriendlyVisible(true)}>Play Friendly</Button>
    <Condition player={hero} compact />
    {unread.length > 0 && <Pressable onPress={onInbox} disabled={!onInbox} accessibilityRole="button" accessibilityLabel={`View ${unread.length} unread updates`} style={styles.card}>
      <View style={styles.between}><Text style={styles.eyebrow}>Latest updates</Text><Text style={styles.value}>{unread.length} unread</Text></View>
      {unread.slice(0, 3).map((notification) => {
        const event = career.tournaments.find((item) => item.id === notification.tournamentId);
        const match = event ? allMatches(event).find((item) => item.id === notification.matchId) : undefined;
        const title = notification.type === 'draw' ? 'Draw ready'
          : notification.type === 'heroMatch' ? (!match?.winnerId ? 'Match result' : match.winnerId === career.heroId ? 'You won your match' : 'You lost your match')
            : notification.type === 'missedEntry' ? 'Tournament entry missed'
              : notification.type === 'admitted' ? 'Application accepted'
                : notification.type === 'rejected' ? 'Application unsuccessful'
                : notification.type === 'waitlisted' ? 'Placed on waitlist'
                  : notification.type === 'fee' ? 'Entry fee charged'
                    : notification.type === 'prize' ? `Prize money · ${formatMoney(event?.prizeAwards[career.heroId] ?? 0)}`
                      : notification.type === 'cancelled' ? 'Tournament cancelled' : 'Tournament complete';
        return <View key={notification.id} style={local.updateRow}><Text style={styles.value}>{title}</Text><Text style={styles.muted}>{event?.name ?? 'Tournament'}</Text></View>;
      })}
      {unread.length > 3 && <Text style={styles.muted}>+{unread.length - 3} more updates</Text>}
      {onInbox && <Text style={styles.eyebrow}>Open inbox ›</Text>}
    </Pressable>}
    {current ? <View style={styles.card}>
      <View style={styles.between}><Text style={styles.eyebrow}>{current.status === 'upcoming' ? 'Next tournament' : 'Current tournament'}</Text><StatusBadge tournament={current} /></View>
      <Pressable onPress={() => onTournament(current.id)} accessibilityRole="button" accessibilityLabel={`Open ${current.name}`}><Text style={styles.sectionTitle}>{current.name} ›</Text></Pressable>
      <Text style={styles.muted}>{current.city}, {current.country} · {gameDay(current.startDay)}</Text>
      <Text style={styles.muted}>{current.tier} · {current.drawSize} draw · {gameDay(current.startDay)}–{gameDay(current.endDay)}</Text>
      {current.championId && <Text style={styles.value}>Champion: {playerName(career, current.championId)}</Text>}
      {heroAward && <Text style={styles.value}>{placementLabels[heroAward.placement]} · +{heroAward.points} points</Text>}
      <LatestResults career={career} tournament={current} onMatch={(matchId) => onTournament(current.id, matchId)} />
      <NextRound career={career} tournament={current} />
      <TournamentActions career={career} tournament={current} commands={commands} />
      <Button onPress={() => onTournament(current.id)}>View tournament</Button>
    </View> : <View style={styles.card}><Text style={styles.eyebrow}>Tour period complete</Text><Text style={styles.muted}>Advance time to reach the next tour period.</Text></View>}
    <Portal><Dialog visible={friendlyVisible} onDismiss={() => setFriendlyVisible(false)}>
      <Dialog.Title>Choose an opponent</Dialog.Title>
      <Dialog.Content><ScrollView style={{ maxHeight: 360 }}>
        {career.players.filter(player => !player.isHero).map(player => <Pressable key={player.id} accessibilityRole="radio" accessibilityState={{ checked: opponentId === player.id }} onPress={() => setOpponentId(player.id)} style={[local.listRow, opponentId === player.id && local.matchWinner]}>
          <View style={styles.grow}><Text style={styles.value}>{player.name}</Text><Text style={styles.muted}>{player.country} · {player.hometown}</Text></View>
        </Pressable>)}
      </ScrollView></Dialog.Content>
      <Dialog.Actions>
        <Button onPress={() => setFriendlyVisible(false)}>Cancel</Button>
        <Button disabled={!opponentId || commands.busy} onPress={() => { void commands.playFriendlyMatch(opponentId).then(() => { setFriendlyResultPending(true); setFriendlyVisible(false); setOpponentId(''); }); }}>Play Friendly</Button>
      </Dialog.Actions>
    </Dialog>
    <MatchReport career={career} match={friendlyResult} subtitle="Friendly match" onDismiss={() => setFriendlyResult(null)} onPlayer={onPlayer} />
  </Portal>
  </View>;
}


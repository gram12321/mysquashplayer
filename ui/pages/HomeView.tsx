import { StatusBadge } from '../components/StatusBadge';
import { Condition, LatestResults, NextRound, TournamentActions } from './TournamentSummary';
import type { Commands } from '../utils/types';
import { gameDay, getMyTournaments, placementLabels, playerName } from '../utils/tournamentPresentation';
import { localStyles as local } from '../theme/styles';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Chip, Dialog, Portal, Text } from 'react-native-paper';
import { getRankings, type Career } from '../../game/core';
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
  const [tournamentTab, setTournamentTab] = useState<'current' | 'upcoming'>('current');
  const myTournaments = getMyTournaments(career, tournamentTab);
  const hero = career.players.find((player) => player.id === career.heroId);
  const rank = getRankings(career).find((entry) => entry.player.id === career.heroId);
  if (!hero) return <Text style={styles.muted}>Career information is unavailable.</Text>;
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
    <View style={styles.list}>
      <Text style={styles.sectionTitle}>My tournaments</Text>
      <View style={styles.wrap} accessibilityRole="tablist">
        {(['current', 'upcoming'] as const).map((tab) => <Chip key={tab} selected={tournamentTab === tab} onPress={() => setTournamentTab(tab)} accessibilityRole="tab" accessibilityState={{ selected: tournamentTab === tab }}>{tab === 'current' ? 'Current tournaments' : 'Upcoming tournaments'}</Chip>)}
      </View>
      {myTournaments.length === 0 ? <Text style={styles.muted}>{tournamentTab === 'current' ? 'You have no current tournaments.' : 'You have no upcoming tournaments.'}</Text> : myTournaments.map((current) => {
        const heroAward = current.awards.find((award) => award.playerId === career.heroId);
        return <View key={current.id} style={styles.card}>
      <View style={styles.between}><Text style={styles.eyebrow}>{tournamentTab === 'current' ? 'Current tournament' : 'Upcoming tournament'}</Text><StatusBadge tournament={current} /></View>
      <Pressable onPress={() => onTournament(current.id)} accessibilityRole="button" accessibilityLabel={`Open ${current.name}`}><Text style={styles.sectionTitle}>{current.name} ›</Text></Pressable>
      <Text style={styles.muted}>{current.city}, {current.country} · {gameDay(current.startDay)}</Text>
      <Text style={styles.muted}>{current.tier} · {current.drawSize} draw · {gameDay(current.startDay)}–{gameDay(current.endDay)}</Text>
      {current.championId && <Text style={styles.value}>Champion: {playerName(career, current.championId)}</Text>}
      {heroAward && <Text style={styles.value}>{placementLabels[heroAward.placement]} · +{heroAward.points} points</Text>}
      <LatestResults career={career} tournament={current} onMatch={(matchId) => onTournament(current.id, matchId)} />
      <NextRound career={career} tournament={current} />
      <TournamentActions career={career} tournament={current} commands={commands} />
      <Button onPress={() => onTournament(current.id)}>View tournament</Button>
    </View>;
      })}
    </View>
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


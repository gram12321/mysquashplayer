import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, Portal, Text } from 'react-native-paper';

import { DRAW_DAY_OF_WEEK, getNextTournament, getGameWins, getRankings, type Career, type Match, type Player, type Tournament } from '../game/core';
import { colors, styles } from './styles';

type Commands = {
  busy: boolean;
  setTournamentEntry: (tournamentId: string, enterHero: boolean) => void;
  advanceDay: () => void;
};

const roundNames = ['Round of 16', 'Quarterfinals', 'Semifinals', 'Final'];
const placementLabels: Record<string, string> = {
  champion: 'Champion', finalist: 'Finalist', semifinalist: 'Semifinalist',
  quarterfinalist: 'Quarterfinalist', firstRound: 'Round of 16',
};

function playerName(career: Career, id: string | null): string {
  return id ? career.players.find((player) => player.id === id)?.name ?? 'Unknown player' : 'To be decided';
}

function StatusBadge({ tournament }: { tournament: Tournament }) {
  const label = tournament.status === 'upcoming' ? 'Upcoming' : tournament.status === 'inProgress' ? 'In progress' : 'Completed';
  return <View style={styles.badge}><Text style={styles.badgeText}>{label}</Text></View>;
}

function LatestResults({ career, tournament }: { career: Career; tournament: Tournament }) {
  const completed = tournament.rounds.map((round, index) => ({ round, index }))
    .filter(({ round }) => round.some((match) => match.winnerId !== null));
  const latest = completed[completed.length - 1];
  if (!latest) return null;
  const heroMatch = [...completed].reverse().flatMap(({ round }) => round)
    .find((match) => match.player1Id === career.heroId || match.player2Id === career.heroId);
  if (!heroMatch) return <Text style={styles.muted}>{roundNames[latest.index]} complete</Text>;
  const wins = getGameWins(heroMatch);
  const isFirst = heroMatch.player1Id === career.heroId;
  const heroWins = isFirst ? wins.player1 : wins.player2;
  const opponentWins = isFirst ? wins.player2 : wins.player1;
  const opponent = isFirst ? heroMatch.player2Id : heroMatch.player1Id;
  return <View style={local.result}>
    <Text style={styles.eyebrow}>Your latest match · {heroMatch.winnerId === career.heroId ? 'Win' : 'Loss'}</Text>
    <View style={styles.between}>
      <View style={styles.grow}><Text style={styles.value}>vs {playerName(career, opponent)}</Text><Text style={styles.muted}>{roundNames[heroMatch.round - 1]}</Text></View>
      <Text style={local.resultScore}>{heroWins}–{opponentWins}</Text>
    </View>
    <Text style={styles.muted}>Games: {heroMatch.games.map((game) => isFirst ? `${game.player1}–${game.player2}` : `${game.player2}–${game.player1}`).join('  ·  ')}</Text>
  </View>;
}

function NextRound({ career, tournament }: { career: Career; tournament: Tournament }) {
  if (tournament.status !== 'inProgress') return null;
  const index = tournament.rounds.findIndex((round) => round.some((match) => match.winnerId === null));
  if (index < 0) return null;
  const match = tournament.rounds[index].find((item) => item.player1Id === career.heroId || item.player2Id === career.heroId);
  const opponent = match ? (match.player1Id === career.heroId ? match.player2Id : match.player1Id) : null;
  return <View style={local.result}>
    <Text style={styles.eyebrow}>Next round · Week {tournament.week}, day {DRAW_DAY_OF_WEEK + index + 1}</Text>
    <Text style={styles.value}>{roundNames[index]}</Text>
    {match && <Text style={styles.muted}>Your opponent: {playerName(career, opponent)}</Text>}
  </View>;
}

export function TournamentActions({ tournament, commands }: { tournament: Tournament; commands: Commands }) {
  if (tournament.status !== 'upcoming') return null;
  const entered = tournament.heroEntered === true;
  return <View style={styles.list}>
    <Text style={styles.muted}>{entered ? 'You are entered. You can withdraw before the draw.' : `Enter before the draw on day ${DRAW_DAY_OF_WEEK}. Otherwise, you will miss this tournament.`}</Text>
    <Button mode={entered ? 'outlined' : 'contained'} style={styles.button} contentStyle={styles.buttonContent} buttonColor={entered ? undefined : colors.accent} textColor={entered ? undefined : colors.background} disabled={commands.busy} onPress={() => commands.setTournamentEntry(tournament.id, !entered)}>{entered ? 'Withdraw entry' : 'Enter tournament'}</Button>
  </View>;
}

export function HomeView({ career, commands, onTournament, onPlayer, onInbox }: {
  career: Career; commands: Commands; onTournament: (id: string) => void; onPlayer: (id: string) => void; onInbox?: () => void;
}) {
  const current = getNextTournament(career);
  const hero = career.players.find((player) => player.id === career.heroId);
  const rank = getRankings(career).find((entry) => entry.player.id === career.heroId);
  if (!hero) return <Text style={styles.muted}>Career information is unavailable.</Text>;
  const heroAward = current?.awards.find((award) => award.playerId === career.heroId);
  const unread = career.notifications.filter((notification) => !notification.read).reverse();
  return <View style={styles.list}>
    <View style={styles.intro}>
      <Text style={styles.eyebrow}>Season {career.season} · Week {career.week} · Day {career.dayOfWeek}</Text>
      <Text style={styles.title}>Your tour, {hero.name}</Text>
      <Pressable onPress={() => onPlayer(hero.id)} accessibilityRole="button" accessibilityLabel={`View ${hero.name}'s profile`} style={local.heroStrip}>
        <View style={styles.grow}><Text style={styles.value}>{hero.name}</Text><Text style={styles.muted}>{hero.country} · {rank?.points ?? 0} ranking points</Text></View>
        <Text style={styles.statValue}>#{rank?.rank ?? '–'}</Text>
      </Pressable>
    </View>
    {unread.length > 0 && <Pressable onPress={onInbox} disabled={!onInbox} accessibilityRole="button" accessibilityLabel={`View ${unread.length} unread updates`} style={styles.card}>
      <View style={styles.between}><Text style={styles.eyebrow}>Latest updates</Text><Text style={styles.value}>{unread.length} unread</Text></View>
      {unread.slice(0, 3).map((notification) => {
        const event = career.tournaments.find((item) => item.id === notification.tournamentId);
        const match = event?.rounds.flat().find((item) => item.id === notification.matchId);
        const title = notification.type === 'draw' ? 'Draw ready'
          : notification.type === 'heroMatch' ? (!match?.winnerId ? 'Match result' : match.winnerId === career.heroId ? 'You won your match' : 'You lost your match')
            : notification.type === 'missedEntry' ? 'Tournament entry missed' : 'Tournament complete';
        return <View key={notification.id} style={local.updateRow}><Text style={styles.value}>{title}</Text><Text style={styles.muted}>{event?.name ?? 'Tournament'}</Text></View>;
      })}
      {unread.length > 3 && <Text style={styles.muted}>+{unread.length - 3} more updates</Text>}
      {onInbox && <Text style={styles.eyebrow}>Open inbox ›</Text>}
    </Pressable>}
    {current ? <View style={styles.card}>
      <View style={styles.between}><Text style={styles.eyebrow}>{current.status === 'upcoming' ? 'Next tournament' : 'Current tournament'}</Text><StatusBadge tournament={current} /></View>
      <Text style={styles.sectionTitle}>{current.name}</Text>
      <Text style={styles.muted}>{current.city}, {current.country} · Week {current.week}</Text>
      {current.status === 'upcoming' && <Text style={styles.muted}>Draw: week {current.week}, day {DRAW_DAY_OF_WEEK} · Matches: days {DRAW_DAY_OF_WEEK + 1}–{DRAW_DAY_OF_WEEK + roundNames.length}</Text>}
      {current.championId && <Text style={styles.value}>Champion: {playerName(career, current.championId)}</Text>}
      {heroAward && <Text style={styles.value}>{placementLabels[heroAward.placement]} · +{heroAward.points} points</Text>}
      <LatestResults career={career} tournament={current} />
      <NextRound career={career} tournament={current} />
      <TournamentActions tournament={current} commands={commands} />
      <Button onPress={() => onTournament(current.id)}>View tournament</Button>
    </View> : <View style={styles.card}><Text style={styles.eyebrow}>Season complete</Text><Text style={styles.muted}>Advance time to reach the next season.</Text></View>}
    <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} textColor={colors.background} disabled={commands.busy} onPress={commands.advanceDay}>Advance one day</Button>
  </View>;
}

export function CalendarView({ career, onTournament }: { career: Career; onTournament: (id: string) => void }) {
  const current = getNextTournament(career);
  const future = career.tournaments.filter((item) => item.id !== current?.id && item.status === 'upcoming');
  const past = career.tournaments.filter((item) => item.id !== current?.id && item.status !== 'upcoming').reverse();
  const groups = [{ label: 'Current or next event', tournaments: current ? [current] : [] }, { label: 'Coming up', tournaments: future }, { label: 'Past events', tournaments: past }];
  return <View style={styles.list}>
    <View style={styles.intro}><Text style={styles.eyebrow}>Season {career.season}</Text><Text style={styles.title}>Tour calendar</Text><Text style={styles.muted}>Current, upcoming and past tournaments.</Text></View>
    {groups.filter((group) => group.tournaments.length > 0).map((group) => <View key={group.label} style={local.group}>
      <Text style={styles.eyebrow}>{group.label}</Text>
      {group.tournaments.map((tournament) => <Pressable key={tournament.id} onPress={() => onTournament(tournament.id)} accessibilityRole="button" accessibilityLabel={`View ${tournament.name}, season ${tournament.season}, week ${tournament.week}`} style={local.listRow}>
        <View style={local.week}><Text style={styles.eyebrow}>WEEK</Text><Text style={styles.value}>{tournament.week}</Text></View>
        <View style={styles.grow}><Text style={styles.value}>{tournament.name}</Text><Text style={styles.muted}>{tournament.city}, {tournament.country} · S{tournament.season}</Text>{tournament.championId && <Text style={styles.muted}>Champion: {playerName(career, tournament.championId)}</Text>}</View>
        <StatusBadge tournament={tournament} />
      </Pressable>)}
    </View>)}
  </View>;
}

function MatchDialog({ career, match, onDismiss, onPlayer }: { career: Career; match: Match | null; onDismiss: () => void; onPlayer: (id: string) => void }) {
  if (!match) return null;
  const wins = getGameWins(match);
  return <Portal><Dialog visible onDismiss={onDismiss}>
    <Dialog.Title>{roundNames[match.round - 1]} · {match.winnerId ? 'Result' : 'Match'}</Dialog.Title>
    <Dialog.Content>
      {([match.player1Id, match.player2Id] as const).map((id, index) => <Pressable key={index} disabled={!id} accessibilityRole="button" accessibilityLabel={id ? `View ${playerName(career, id)}` : 'Player to be decided'} onPress={() => { if (id) { onDismiss(); onPlayer(id); } }} style={local.dialogPlayer}>
        <Text style={[styles.grow, styles.value, id !== null && match.winnerId === id && styles.winner]}>{playerName(career, id)}{id !== null && match.winnerId === id ? ' · Winner' : ''}</Text>
        {match.winnerId && <Text style={styles.statValue}>{index === 0 ? wins.player1 : wins.player2}</Text>}
      </Pressable>)}
      {match.games.length > 0 ? <Text style={styles.muted}>Game scores: {match.games.map((game) => `${game.player1}–${game.player2}`).join('  ·  ')}</Text> : <Text style={styles.muted}>This match has not been played.</Text>}
    </Dialog.Content>
    <Dialog.Actions><Button onPress={onDismiss}>Close</Button></Dialog.Actions>
  </Dialog></Portal>;
}

export function TournamentView({ career, tournament, commands, onPlayer, initialMatchId }: {
  career: Career; tournament: Tournament; commands: Commands; onBack: () => void; onPlayer: (id: string) => void; initialMatchId?: string;
}) {
  const initialMatch = tournament.rounds.flat().find((match) => match.id === initialMatchId) ?? null;
  const [roundIndex, setRoundIndex] = useState(initialMatch ? initialMatch.round - 1 : 0);
  const [section, setSection] = useState<'draw' | 'players' | 'results'>('draw');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(initialMatch);
  const round = tournament.rounds[roundIndex] ?? [];
  useEffect(() => {
    if (initialMatch) { setRoundIndex(initialMatch.round - 1); return; }
    const completedIndex = tournament.rounds.reduce((latest, matches, index) => matches.some((match) => match.winnerId !== null) ? index : latest, -1);
    if (completedIndex >= 0) setRoundIndex(completedIndex);
  }, [initialMatch, tournament.rounds]);
  const awards = [...tournament.awards].sort((a, b) => b.points - a.points);
  return <View style={styles.list}>
    <View style={styles.card}>
      <View style={styles.between}><Text style={[styles.sectionTitle, styles.grow]}>{tournament.name}</Text><StatusBadge tournament={tournament} /></View>
      <Text style={styles.muted}>{tournament.city}, {tournament.country} · Season {tournament.season}, week {tournament.week}</Text>
      <Text style={styles.muted}>Draw: day {DRAW_DAY_OF_WEEK} · Matches: days {DRAW_DAY_OF_WEEK + 1}–{DRAW_DAY_OF_WEEK + roundNames.length} of week {tournament.week}</Text>
      {tournament.heroEntered !== null && <Text style={styles.muted}>{tournament.status === 'upcoming' ? (tournament.heroEntered ? 'You are entered' : 'Entry withdrawn') : (tournament.heroEntered ? 'You entered this tournament' : 'You did not enter this tournament')}</Text>}
      {tournament.championId && <Text style={styles.value}>Champion: {playerName(career, tournament.championId)}</Text>}
      <LatestResults career={career} tournament={tournament} />
      <NextRound career={career} tournament={tournament} />
      <TournamentActions tournament={tournament} commands={commands} />
    </View>
    <View style={styles.wrap}>
      {(['draw', 'players', 'results'] as const).map((value) => <Chip key={value} selected={section === value} onPress={() => setSection(value)}>{value === 'draw' ? 'Draw' : value === 'players' ? 'Players' : 'Results'}</Chip>)}
    </View>
    {section === 'draw' && (tournament.rounds.length === 0 ? <Text style={local.empty}>The draw appears when this tournament starts.</Text> : <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel="Tournament rounds"><View style={styles.row}>
        {roundNames.map((name, index) => <Chip key={name} selected={roundIndex === index} onPress={() => setRoundIndex(index)}>{name}</Chip>)}
      </View></ScrollView>
      <View style={styles.between}><Text style={styles.sectionTitle}>{roundNames[roundIndex]}</Text><Text style={styles.muted}>Day {DRAW_DAY_OF_WEEK + roundIndex + 1}</Text></View>
      {round.map((match, index) => {
        const wins = getGameWins(match);
        const isHeroMatch = match.player1Id === career.heroId || match.player2Id === career.heroId;
        return <Pressable key={match.id} onPress={() => setSelectedMatch(match)} accessibilityRole="button" accessibilityLabel={`Match ${index + 1}: ${playerName(career, match.player1Id)} versus ${playerName(career, match.player2Id)}${match.winnerId ? ', completed' : ', pending'}`} style={[local.match, isHeroMatch && local.heroMatch]}>
          <View style={styles.between}><Text style={styles.eyebrow}>{isHeroMatch ? 'Your match' : `Match ${index + 1}`}</Text><Text style={styles.muted}>{match.winnerId ? 'Complete' : 'Pending'}</Text></View>
          {([match.player1Id, match.player2Id] as const).map((id, playerIndex) => <View key={playerIndex} style={local.matchPlayer}>
            <Text style={[styles.grow, styles.body, match.winnerId === id && id !== null && styles.winner]}>{playerName(career, id)}{match.winnerId === id && id !== null ? ' · Winner' : ''}</Text>
            {match.winnerId && <Text style={styles.value}>{playerIndex === 0 ? wins.player1 : wins.player2}</Text>}
          </View>)}
          {match.games.length > 0 && <Text style={styles.muted}>Games: {match.games.map((game) => `${game.player1}–${game.player2}`).join('  ·  ')}</Text>}
        </Pressable>;
      })}
    </>)}
    {section === 'players' && (tournament.seeds.length === 0 ? <Text style={local.empty}>Players are selected when the draw is made.</Text> : tournament.seeds.map((id, index) => <Pressable key={id} onPress={() => onPlayer(id)} accessibilityRole="button" accessibilityLabel={`Seed ${index + 1}, ${playerName(career, id)}`} style={local.listRow}><Text style={styles.rank}>{index + 1}</Text><Text style={[styles.value, styles.grow]}>{playerName(career, id)}{id === career.heroId ? ' · You' : ''}</Text><Text style={styles.muted}>Seed</Text></Pressable>))}
    {section === 'results' && (awards.length === 0 ? <Text style={local.empty}>Final placements and points appear when the tournament is complete.</Text> : awards.map((award) => <Pressable key={award.playerId} onPress={() => onPlayer(award.playerId)} accessibilityRole="button" accessibilityLabel={`${playerName(career, award.playerId)}, ${placementLabels[award.placement]}, ${award.points} points`} style={local.listRow}><View style={styles.grow}><Text style={styles.value}>{playerName(career, award.playerId)}{award.playerId === career.heroId ? ' · You' : ''}</Text><Text style={styles.muted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={styles.value}>+{award.points} pts</Text></Pressable>))}
    <MatchDialog career={career} match={selectedMatch} onDismiss={() => setSelectedMatch(null)} onPlayer={onPlayer} />
  </View>;
}

export function RankingsView({ career, onPlayer }: { career: Career; onPlayer: (id: string) => void }) {
  const rankings = getRankings(career);
  const hero = rankings.find((entry) => entry.player.id === career.heroId);
  return <View style={styles.list}>
    <View style={styles.intro}><Text style={styles.eyebrow}>The tour</Text><Text style={styles.title}>World rankings</Text><Text style={styles.muted}>Points earned during the last 52 game weeks.</Text></View>
    {hero && <Pressable onPress={() => onPlayer(hero.player.id)} accessibilityRole="button" style={styles.card}><Text style={styles.eyebrow}>Your standing</Text><View style={styles.between}><View style={styles.grow}><Text style={styles.sectionTitle}>{hero.player.name}</Text><Text style={styles.muted}>{hero.points} points · {hero.player.country}</Text></View><Text style={styles.statValue}>#{hero.rank}</Text></View></Pressable>}
    {rankings.map(({ rank, player, points }) => <Pressable key={player.id} onPress={() => onPlayer(player.id)} accessibilityRole="button" accessibilityLabel={`Rank ${rank}, ${player.name}, ${points} points`} style={[local.listRow, player.id === career.heroId && local.heroMatch]}>
      <Text style={styles.rank}>{rank}</Text><View style={styles.grow}><Text style={styles.value}>{player.name}{player.id === career.heroId ? ' · You' : ''}</Text><Text style={styles.muted}>{player.country}</Text></View><Text style={styles.value}>{points} pts</Text>
    </Pressable>)}
  </View>;
}

export function PlayerView({ career, player }: { career: Career; player: Player; onBack: () => void }) {
  const entry = getRankings(career).find((item) => item.player.id === player.id);
  return <View style={styles.list}>
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{player.isHero ? 'Your player' : 'Player profile'}</Text>
      <Text style={styles.title}>{player.name}</Text>
      <Text style={styles.muted}>{player.country} · {player.age} years old</Text>
      <View style={styles.between}><View><Text style={styles.eyebrow}>World rank</Text><Text style={styles.statValue}>#{entry?.rank ?? '–'}</Text></View><View><Text style={styles.eyebrow}>Ranking points</Text><Text style={styles.statValue}>{entry?.points ?? 0}</Text></View></View>
    </View>
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Core skills</Text>
      {(['technical', 'physical', 'mental'] as const).map((skill) => <View key={skill} style={styles.between}><Text style={styles.body}>{skill.charAt(0).toUpperCase() + skill.slice(1)}</Text><Text style={styles.statValue}>{player.skills[skill]}</Text></View>)}
    </View>
    <View style={local.group}>
      <Text style={styles.sectionTitle}>Ranking points</Text><Text style={styles.muted}>Results in the current ranking period.</Text>
      {!entry?.awards.length && <Text style={local.empty}>No ranking points earned yet.</Text>}
      {entry?.awards.map((award) => <View key={award.tournamentId} style={local.listRow}><View style={styles.grow}><Text style={styles.value}>{career.tournaments.find((item) => item.id === award.tournamentId)?.name ?? 'Tournament'}</Text><Text style={styles.muted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={styles.value}>{award.points} pts</Text></View>)}
    </View>
  </View>;
}

const local = StyleSheet.create({
  heroStrip: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  result: { borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: 12, gap: 4, marginVertical: 4 },
  resultScore: { color: colors.ink, fontSize: 28, fontWeight: '800' },
  group: { gap: 4, marginTop: 10 },
  listRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  week: { width: 42, alignItems: 'center' },
  match: { backgroundColor: colors.surface, borderRadius: 12, padding: 12, gap: 3 },
  heroMatch: { borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: 9 },
  matchPlayer: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dialogPlayer: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8 },
  updateRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 8 },
  empty: { color: colors.muted, paddingVertical: 16, lineHeight: 21 },
});

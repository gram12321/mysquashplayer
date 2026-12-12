import { createElement, useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, Chip, Dialog, Portal, Text } from 'react-native-paper';

import { DRAW_DAY_OF_WEEK, getConditionStrengthAdjustment, getNextTournament, getGameWins, getRankings, type Career, type Match, type Player, type Tournament } from '../game/core';
import { CONDITION } from '../game/core/players/PlayerConstants';
import { colors, styles } from './styles';
import { conditionLabel, statColor } from './statPresentation';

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

function Condition({ player, compact = false }: { player: Player; compact?: boolean }) {
  const adjustment = getConditionStrengthAdjustment(player);
  const roundedAdjustment = Math.round(adjustment * 1000) / 10;
  const values = [
    { key: 'energy', label: 'Energy', value: player.condition.energy, description: 'Restores over time; matches use energy.' },
    { key: 'matchForm', label: 'Match form', value: player.condition.matchForm, description: 'Improves by playing; gradually fades between matches.' },
    { key: 'morale', label: 'Morale', value: player.condition.morale, description: 'Changes with results and tournament expectations.' },
  ] as const;
  return <View style={styles.card}>
    <Text style={styles.sectionTitle}>{compact ? 'Your condition' : 'Condition'}</Text>
    <Text style={styles.muted}>Higher is better. These values affect match performance.</Text>
    <Text style={styles.body}>Current match strength: {roundedAdjustment > 0 ? '+' : ''}{roundedAdjustment} from condition</Text>
    {values.map(({ key, label, value, description }) => <View key={label} style={local.conditionRow}>
      <View style={styles.between}><Text style={styles.value}>{label}</Text><Text style={[styles.value, { color: statColor(value) }]}>{conditionLabel(key, value)} · {Math.round(value * 100)}</Text></View>
      {!compact && <Text style={styles.muted}>{description}</Text>}
    </View>)}
  </View>;
}

function LatestResults({ career, tournament, onMatch }: { career: Career; tournament: Tournament; onMatch: (matchId: string) => void }) {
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
  const heroWon = heroMatch.winnerId === career.heroId;
  const hero = career.players.find((player) => player.id === career.heroId);
  const endEnergy = heroMatch.endEnergy ? (isFirst ? heroMatch.endEnergy.player1 : heroMatch.endEnergy.player2) : null;
  return <Pressable onPress={() => onMatch(heroMatch.id)} accessibilityRole="button" accessibilityLabel="Open latest match report" style={local.result}>
    <Text style={styles.eyebrow}>Your latest match · {heroMatch.winnerId === career.heroId ? 'Win' : 'Loss'}</Text>
    <View style={styles.between}>
      <View style={styles.grow}><Text style={styles.value}>vs {playerName(career, opponent)}</Text><Text style={styles.muted}>{roundNames[heroMatch.round - 1]}</Text></View>
      <Text style={local.resultScore}>{heroWins}–{opponentWins}</Text>
    </View>
    <Text style={styles.muted}>Games: {heroMatch.games.map((game) => isFirst ? `${game.player1}–${game.player2}` : `${game.player2}–${game.player1}`).join('  ·  ')}</Text>
    <Text style={styles.eyebrow}>Match effects before limits and tournament morale</Text>
    <Text style={styles.muted}>End energy {endEnergy === null ? '—' : `${Math.round(endEnergy * 100)}%`} · Match form +{Math.round(CONDITION.matchFormGain * 100)}% · Morale {heroWon ? '+' : '−'}{Math.round(CONDITION.matchMoraleChange * 100)}%</Text>
    <Text style={styles.eyebrow}>Open match report ›</Text>
  </Pressable>;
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
  career: Career; commands: Commands; onTournament: (id: string, matchId?: string) => void; onPlayer: (id: string) => void; onInbox?: () => void;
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
    <Condition player={hero} compact />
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
      <Pressable onPress={() => onTournament(current.id)} accessibilityRole="button" accessibilityLabel={`Open ${current.name}`}><Text style={styles.sectionTitle}>{current.name} ›</Text></Pressable>
      <Text style={styles.muted}>{current.city}, {current.country} · Week {current.week}</Text>
      {current.status === 'upcoming' && <Text style={styles.muted}>Draw: week {current.week}, day {DRAW_DAY_OF_WEEK} · Matches: days {DRAW_DAY_OF_WEEK + 1}–{DRAW_DAY_OF_WEEK + roundNames.length}</Text>}
      {current.championId && <Text style={styles.value}>Champion: {playerName(career, current.championId)}</Text>}
      {heroAward && <Text style={styles.value}>{placementLabels[heroAward.placement]} · +{heroAward.points} points</Text>}
      <LatestResults career={career} tournament={current} onMatch={(matchId) => onTournament(current.id, matchId)} />
      <NextRound career={career} tournament={current} />
      <TournamentActions tournament={current} commands={commands} />
      <Button onPress={() => onTournament(current.id)}>View tournament</Button>
    </View> : <View style={styles.card}><Text style={styles.eyebrow}>Season complete</Text><Text style={styles.muted}>Advance time to reach the next season.</Text></View>}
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

function MatchDialog({ career, tournament, match, onDismiss, onPlayer }: { career: Career; tournament: Tournament; match: Match | null; onDismiss: () => void; onPlayer: (id: string) => void }) {
  const { height } = useWindowDimensions();
  const [expanded, setExpanded] = useState<{ matchId: string; games: number[] } | null>(null);
  if (!match) return null;
  const wins = getGameWins(match);
  return <Portal><Dialog visible onDismiss={onDismiss} style={local.reportDialog}>
    <Dialog.Title>Match report</Dialog.Title>
    <Dialog.Content>
      <ScrollView style={{ maxHeight: height * 0.6 }}>
      <Text style={styles.muted}>{tournament.name} · {roundNames[match.round - 1]}</Text>
      <View style={local.reportSection}>
        <Text style={styles.eyebrow}>{match.winnerId ? 'Final result' : 'Upcoming match'}</Text>
        {([match.player1Id, match.player2Id] as const).map((id, index) => <Pressable key={index} disabled={!id} accessibilityRole="button" accessibilityLabel={id ? `View ${playerName(career, id)}` : 'Player to be decided'} onPress={() => { if (id) { onDismiss(); onPlayer(id); } }} style={local.dialogPlayer}>
          <View style={styles.grow}><Text style={[styles.value, id !== null && match.winnerId === id && styles.winner]}>{playerName(career, id)}</Text><Text style={styles.muted}>{id !== null && match.winnerId === id ? 'Winner' : id ? 'View player ›' : 'Awaiting player'}{match.endEnergy ? ` · End energy ${Math.round((index === 0 ? match.endEnergy.player1 : match.endEnergy.player2) * 100)}%` : ''}</Text></View>
          {match.winnerId && <Text style={styles.statValue}>{index === 0 ? wins.player1 : wins.player2}</Text>}
        </Pressable>)}
      </View>
      {match.games.length > 0 ? <View style={local.reportSection}>
        <Text style={styles.eyebrow}>Game scores</Text>
        <View style={local.gameScores}>{match.games.map((game, index) => <View key={index} style={local.gameScore}><Text style={styles.muted}>Game {index + 1}</Text><Text style={styles.value}>{game.player1}–{game.player2}</Text></View>)}</View>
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
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isExpanded }} accessibilityLabel={`Game ${index + 1}, ${game.player1} to ${game.player2}, point breakdown`} onPress={() => setExpanded((current) => {
              const games = current?.matchId === match.id ? current.games : [];
              return { matchId: match.id, games: games.includes(index) ? games.filter((item) => item !== index) : [...games, index] };
            })} style={local.pointToggle}>
              <Text style={styles.value}>Game {index + 1} · {game.player1}–{game.player2}</Text>
            </Pressable>
            {isExpanded && <View style={local.pointGrid} accessibilityLabel={`Game ${index + 1} point scores`}>
              {points.map((point) => <View key={point.pointIndex} style={local.pointCell} accessible accessibilityLabel={`Point ${point.pointIndex + 1}, ${playerName(career, point.winner === 1 ? match.player1Id : match.player2Id)} scored, ${point.player1} to ${point.player2}`}>
                <Text style={styles.muted}>{point.pointIndex + 1}</Text>
                <Text style={styles.value}>{point.player1}–{point.player2}</Text>
              </View>)}
            </View>}
          </View>;
        })}
      </View> : <Text style={local.reportSection}>This match has not been played.</Text>}
      </ScrollView>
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
      <LatestResults career={career} tournament={tournament} onMatch={(matchId) => setSelectedMatch(tournament.rounds.flat().find((match) => match.id === matchId) ?? null)} />
      <NextRound career={career} tournament={tournament} />
      <TournamentActions tournament={tournament} commands={commands} />
    </View>
    <View style={styles.wrap}>
      {(['draw', 'players', 'results'] as const).map((value) => <Chip key={value} selected={section === value} onPress={() => setSection(value)}>{value === 'draw' ? 'Draw' : value === 'players' ? 'Players' : 'Results'}</Chip>)}
    </View>
    {section === 'draw' && (tournament.rounds.length === 0 ? <Text style={local.empty}>The draw appears when this tournament starts.</Text> : <>
      <View style={styles.wrap} accessibilityLabel="Tournament rounds">
        {roundNames.map((name, index) => <Chip key={name} selected={roundIndex === index} onPress={() => setRoundIndex(index)}>{name}</Chip>)}
      </View>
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
    <MatchDialog career={career} tournament={tournament} match={selectedMatch} onDismiss={() => setSelectedMatch(null)} onPlayer={onPlayer} />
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

const countryCodes: Record<string, string> = {
  Australia: 'au', Canada: 'ca', Denmark: 'dk', Egypt: 'eg', England: 'gb', France: 'fr', Germany: 'de',
  India: 'in', Malaysia: 'my', 'New Zealand': 'nz', Pakistan: 'pk', Spain: 'es', 'United States': 'us',
};

// Native fallback images from https://flagpedia.net/download/api.
const nativeFlags: Record<string, number> = {
  au: require('../assets/flags/au.png'), ca: require('../assets/flags/ca.png'), dk: require('../assets/flags/dk.png'),
  eg: require('../assets/flags/eg.png'), gb: require('../assets/flags/gb.png'), fr: require('../assets/flags/fr.png'),
  de: require('../assets/flags/de.png'), in: require('../assets/flags/in.png'), my: require('../assets/flags/my.png'),
  nz: require('../assets/flags/nz.png'), pk: require('../assets/flags/pk.png'), es: require('../assets/flags/es.png'),
  us: require('../assets/flags/us.png'),
};

function CountryFlag({ country }: { country: string }) {
  const code = countryCodes[country];
  if (!code) return null;
  if (Platform.OS === 'web') return createElement('span', { className: `fi fi-${code}`, 'aria-hidden': true, style: { fontSize: 18 } });
  return <Image source={nativeFlags[code]} style={local.flag} accessibilityElementsHidden importantForAccessibility="no" />;
}

export function PlayerView({ career, player, onMatch }: { career: Career; player: Player; onMatch: (tournamentId: string, matchId: string) => void }) {
  const entry = getRankings(career).find((item) => item.player.id === player.id);
  const matches = career.tournaments.flatMap((tournament) => tournament.rounds.flatMap((round) => round
    .filter((match) => match.winnerId && (match.player1Id === player.id || match.player2Id === player.id))
    .map((match) => ({ tournament, match }))))
    .sort((a, b) => b.tournament.absoluteWeek - a.tournament.absoluteWeek || b.match.round - a.match.round);
  const victories = matches.filter(({ match }) => match.winnerId === player.id).length;
  return <View style={local.playerCard}>
      <View style={styles.between}><View style={styles.grow}><Text style={local.playerName}>{player.name}</Text><View style={local.countryRow}><CountryFlag country={player.country} /><Text style={local.playerMuted}>{player.country}</Text></View></View><View style={local.rankBadge}><Text style={local.rankBadgeText}>WR {entry?.rank ?? '–'} | {(entry?.points ?? 0).toLocaleString()}</Text></View></View>
      <View style={local.playerFacts}>
        <View style={local.fact}><Text style={local.playerMuted}>Age</Text><Text style={local.playerText}>⌛ {player.age}</Text></View>
        <View style={local.fact}><Text style={local.playerMuted}>Ranking</Text><Text style={local.playerText}>📈 WR {entry?.rank ?? '–'}</Text></View>
        <View style={local.fact}><Text style={local.playerMuted}>Record</Text><Text style={local.playerText}>📒 {victories}–{matches.length - victories}</Text></View>
      </View>
      {(['technical', 'physical', 'mental'] as const).map((skill) => <View key={skill} style={local.skillRow}>
        <View style={styles.between}><Text style={local.playerMuted}>{skill.charAt(0).toUpperCase() + skill.slice(1)}</Text><Text style={{ color: statColor(player.skills[skill]) }}>{Math.round(player.skills[skill] * 100)}%</Text></View>
        <View style={local.skillBar}><View style={[local.skillFill, { width: `${player.skills[skill] * 100}%`, backgroundColor: statColor(player.skills[skill]) }]} /></View>
      </View>)}
      <View style={local.conditionCards}>
        {([['⚡', 'Energy', 'energy', player.condition.energy], ['✨', 'Morale', 'morale', player.condition.morale], ['🔥', 'Match form', 'matchForm', player.condition.matchForm]] as const).map(([icon, label, key, value]) => <View key={label} style={local.conditionCard}><Text style={local.playerMuted}>{label}</Text><Text style={[local.conditionValue, { color: statColor(value) }]}>{icon} {Math.round(value * 100)}%</Text><Text style={local.playerMuted}>{conditionLabel(key, value)}</Text></View>)}
      </View>
      <Text style={local.playerMuted}>Match strength: {getConditionStrengthAdjustment(player) > 0 ? '+' : ''}{Math.round(getConditionStrengthAdjustment(player) * 1000) / 10} from condition</Text>
      <Text style={local.playerSection}>📚  RECENT MATCHES</Text>
      {matches.length === 0 && <Text style={local.playerMuted}>No matches played yet.</Text>}
      {matches.slice(0, 5).map(({ tournament, match }) => {
        const first = match.player1Id === player.id;
        const wins = getGameWins(match);
        const won = match.winnerId === player.id;
        return <Pressable key={match.id} onPress={() => onMatch(tournament.id, match.id)} accessibilityRole="button" accessibilityLabel={`View match against ${playerName(career, first ? match.player2Id : match.player1Id)}, ${won ? 'won' : 'lost'}`} style={[local.recentMatch, { borderLeftColor: won ? colors.accent : colors.error }]}>
          <View style={styles.grow}><Text style={local.playerValue}>{playerName(career, first ? match.player2Id : match.player1Id)}</Text><Text style={local.playerMuted}>{tournament.name} · {roundNames[match.round - 1]}</Text></View>
          <Text style={[local.playerValue, { color: won ? colors.accent : colors.error }]}>{first ? wins.player1 : wins.player2}–{first ? wins.player2 : wins.player1}</Text>
        </Pressable>;
      })}
      <Text style={local.playerSection}>🏆  RANKING POINTS</Text>
      {!entry?.awards.length && <Text style={local.playerMuted}>No ranking points earned yet.</Text>}
      {entry?.awards.map((award) => <View key={award.tournamentId} style={local.recentMatch}><View style={styles.grow}><Text style={local.playerValue}>{career.tournaments.find((item) => item.id === award.tournamentId)?.name ?? 'Tournament'}</Text><Text style={local.playerMuted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={local.playerValue}>+{award.points} pts</Text></View>)}
  </View>;
}

const local = StyleSheet.create({
  conditionRow: { gap: 2, paddingTop: 4 },
  playerCard: { backgroundColor: colors.surface, padding: 20, gap: 12, borderRadius: 12 },
  playerName: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  playerText: { color: colors.ink, fontSize: 14 },
  playerValue: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  playerMuted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  playerSection: { color: colors.accent, fontWeight: '700', fontSize: 12, letterSpacing: 0.6, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 8, marginTop: 6 },
  rankBadge: { backgroundColor: colors.accentSoft, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  rankBadgeText: { color: colors.accent, fontWeight: '700', fontSize: 12 },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 },
  flag: { width: 24, height: 18, resizeMode: 'contain' },
  playerFacts: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 6 },
  fact: { minWidth: 140, flexGrow: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  skillRow: { gap: 6 },
  skillBar: { height: 18, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.border },
  skillFill: { height: '100%', backgroundColor: colors.accent },
  conditionCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  conditionCard: { flexGrow: 1, minWidth: 90, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.raised, borderRadius: 5, padding: 10 },
  conditionValue: { fontWeight: '700', fontSize: 15 },
  recentMatch: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.raised, borderLeftWidth: 2, borderRadius: 5, padding: 10 },
  heroStrip: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  result: { borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: 12, gap: 4, marginVertical: 4 },
  resultScore: { color: colors.ink, fontSize: 28, fontWeight: '800' },
  group: { gap: 4, marginTop: 10 },
  listRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  week: { width: 42, alignItems: 'center' },
  match: { backgroundColor: colors.surface, borderRadius: 12, padding: 12, gap: 3 },
  heroMatch: { borderLeftWidth: 3, borderLeftColor: colors.accent, paddingLeft: 9 },
  matchPlayer: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 8 },
  reportDialog: { width: '90%', maxWidth: 520, alignSelf: 'center' },
  reportSection: { marginTop: 18, gap: 8, color: colors.muted },
  dialogPlayer: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  gameScores: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gameScore: { minWidth: 76, flexGrow: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, gap: 2 },
  pointGame: { gap: 6, marginTop: 6 },
  pointToggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  pointGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  pointCell: { minWidth: 56, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 5, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  pointWinner: { color: colors.accent, fontSize: 11, fontWeight: '700' },
  updateRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 8 },
  empty: { color: colors.muted, paddingVertical: 16, lineHeight: 21 },
});

import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Chip, Text } from 'react-native-paper';

import { getCurrentTournament, getGameWins, getRankings, type Career, type Player, type Tournament } from '../game/core';
import { colors, styles } from './styles';

type Commands = {
  busy: boolean;
  startTournament: (enterHero: boolean) => void;
  simulateNextRound: () => void;
  simulateTournament: () => void;
  advanceToNextEvent: () => void;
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
  return <View style={styles.list}>
    <Text style={styles.value}>{roundNames[latest.index]} complete</Text>
    {heroMatch && <Text style={styles.muted}>Your latest match: {playerName(career, heroMatch.player1Id)} vs {playerName(career, heroMatch.player2Id)} · Winner: {playerName(career, heroMatch.winnerId)}</Text>}
  </View>;
}

export function TournamentActions({ tournament, commands }: { tournament: Tournament; commands: Commands }) {
  if (tournament.status === 'upcoming') return (
    <View style={styles.list}>
      <Text style={styles.muted}>Choose whether to enter. The draw is made when the tournament starts.</Text>
      <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} disabled={commands.busy} onPress={() => commands.startTournament(true)}>Enter tournament</Button>
      <Button mode="outlined" style={styles.button} contentStyle={styles.buttonContent} disabled={commands.busy} onPress={() => commands.startTournament(false)}>Skip this tournament</Button>
    </View>
  );
  if (tournament.status === 'inProgress') return (
    <View style={styles.list}>
      <Text style={styles.muted}>{tournament.heroEntered ? 'The draw is ready. Simulate each round to follow the tournament.' : 'You skipped this event. Follow the draw or finish the event in one action.'}</Text>
      <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} disabled={commands.busy} onPress={commands.simulateNextRound}>Simulate next round</Button>
      {!tournament.heroEntered && <Button mode="outlined" style={styles.button} contentStyle={styles.buttonContent} disabled={commands.busy} onPress={commands.simulateTournament}>Simulate tournament</Button>}
    </View>
  );
  return <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} disabled={commands.busy} onPress={commands.advanceToNextEvent}>Advance to next event</Button>;
}

export function HomeView({ career, commands, onTournament, onPlayer }: {
  career: Career; commands: Commands; onTournament: (id: string) => void; onPlayer: (id: string) => void;
}) {
  const current = getCurrentTournament(career);
  const hero = career.players.find((player) => player.id === career.heroId);
  const rank = getRankings(career).find((entry) => entry.player.id === career.heroId);
  if (!hero || !current) return <Text style={styles.muted}>Career information is unavailable.</Text>;
  return (
    <View style={styles.list}>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>Season {career.season} · Week {career.week}</Text>
        <Text style={styles.title}>Welcome back, {hero.name}</Text>
        <Text style={styles.muted}>Your tour, one tournament at a time.</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.between}>
          <View><Text style={styles.eyebrow}>Your ranking</Text><Text style={styles.statValue}>#{rank?.rank ?? '–'}</Text></View>
          <View><Text style={styles.eyebrow}>Ranking points</Text><Text style={styles.statValue}>{rank?.points ?? 0}</Text></View>
          <Button onPress={() => onPlayer(hero.id)}>Profile</Button>
        </View>
      </View>
      <View style={styles.card}>
        <View style={styles.between}><Text style={styles.eyebrow}>Current tournament</Text><StatusBadge tournament={current} /></View>
        <Text style={styles.sectionTitle}>{current.name}</Text>
        <Text style={styles.muted}>{current.city}, {current.country} · Season {current.season}, week {current.week}</Text>
        {current.championId && <Text style={styles.value}>Champion: {playerName(career, current.championId)}</Text>}
        <LatestResults career={career} tournament={current} />
        <TournamentActions tournament={current} commands={commands} />
        <Button onPress={() => onTournament(current.id)}>View tournament and draw</Button>
      </View>
    </View>
  );
}

export function CalendarView({ career, onTournament }: { career: Career; onTournament: (id: string) => void }) {
  const current = getCurrentTournament(career);
  return (
    <View style={styles.list}>
      <View style={styles.intro}><Text style={styles.eyebrow}>The tour</Text><Text style={styles.title}>Tournament calendar</Text><Text style={styles.muted}>Browse upcoming events and previous results.</Text></View>
      {[...career.tournaments].reverse().map((tournament) => (
        <Pressable key={tournament.id} onPress={() => onTournament(tournament.id)} accessibilityRole="button" accessibilityLabel={`View ${tournament.name}, season ${tournament.season}, week ${tournament.week}`} style={styles.card}>
          <View style={styles.between}>
            <Text style={[styles.value, styles.grow]}>{tournament.name}</Text>
            <StatusBadge tournament={tournament} />
          </View>
          <Text style={styles.muted}>{tournament.city}, {tournament.country} · S{tournament.season} W{tournament.week}{current?.id === tournament.id ? ' · Current' : ''}</Text>
          {tournament.championId && <Text style={styles.muted}>Champion: {playerName(career, tournament.championId)}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

export function TournamentView({ career, tournament, commands, onBack, onPlayer }: {
  career: Career; tournament: Tournament; commands: Commands; onBack: () => void; onPlayer: (id: string) => void;
}) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [section, setSection] = useState<'draw' | 'players' | 'results'>('draw');
  const current = getCurrentTournament(career);
  const active = current?.id === tournament.id;
  const round = tournament.rounds[roundIndex] ?? [];
  useEffect(() => {
    const completedIndex = tournament.rounds.reduce((latest, matches, index) => matches.some((match) => match.winnerId !== null) ? index : latest, -1);
    if (completedIndex >= 0) setRoundIndex(completedIndex);
  }, [tournament.rounds]);
  return (
    <View style={styles.list}>
      <Button onPress={onBack} style={{ alignSelf: 'flex-start' }}>‹ Calendar</Button>
      <View style={styles.card}>
        <View style={styles.between}><Text style={[styles.sectionTitle, styles.grow]}>{tournament.name}</Text><StatusBadge tournament={tournament} /></View>
        <Text style={styles.muted}>{tournament.city}, {tournament.country} · Season {tournament.season}, week {tournament.week}</Text>
        {tournament.heroEntered !== null && <Text style={styles.muted}>{tournament.heroEntered ? 'You entered this tournament' : 'You skipped this tournament'}</Text>}
        {tournament.championId && <Text style={styles.value}>Champion: {playerName(career, tournament.championId)}</Text>}
        <LatestResults career={career} tournament={tournament} />
        {active && <TournamentActions tournament={tournament} commands={commands} />}
      </View>
      <View style={styles.wrap}>
        {(['draw', 'players', 'results'] as const).map((value) => <Chip key={value} selected={section === value} onPress={() => setSection(value)}>{value === 'draw' ? 'Bracket' : value === 'players' ? 'Players' : 'Results'}</Chip>)}
      </View>
      {section === 'draw' && (tournament.rounds.length === 0 ? <View style={styles.card}><Text style={styles.muted}>The bracket appears when this tournament starts.</Text></View> : <>
        <ScrollView horizontal showsHorizontalScrollIndicator accessibilityLabel="Bracket rounds"><View style={styles.row}>
          {roundNames.map((name, index) => <Chip key={name} selected={roundIndex === index} onPress={() => setRoundIndex(index)}>{name}</Chip>)}
        </View></ScrollView>
        <Text style={styles.sectionTitle}>{roundNames[roundIndex]}</Text>
        {round.map((match, index) => (
          <View key={match.id} style={styles.card}>
            <View style={styles.between}><Text style={styles.muted}>Match {index + 1}</Text><Text style={styles.muted}>{match.winnerId ? 'Completed' : 'Pending'}</Text></View>
            {([match.player1Id, match.player2Id] as const).map((id, playerIndex) => (
              <Pressable key={playerIndex} disabled={!id} onPress={() => id && onPlayer(id)} accessibilityRole="button" accessibilityLabel={id ? `View player ${playerName(career, id)}` : 'Player to be decided'} style={styles.matchRow}>
                <Text style={[styles.grow, styles.body, match.winnerId === id && id !== null && styles.winner]}>{playerName(career, id)}{match.winnerId === id && id !== null ? ' · Winner' : ''}</Text>
                {match.games.length > 0 && <Text style={styles.value}>{playerIndex === 0 ? getGameWins(match).player1 : getGameWins(match).player2}</Text>}
              </Pressable>
            ))}
            {match.games.length > 0 && <Text style={styles.muted}>Game scores: {match.games.map((game) => `${game.player1}–${game.player2}`).join('  ·  ')}</Text>}
          </View>
        ))}
      </>)}
      {section === 'players' && (tournament.seeds.length === 0 ? <View style={styles.card}><Text style={styles.muted}>Players are selected when the draw is made.</Text></View> : tournament.seeds.map((id, index) => <Pressable key={id} onPress={() => onPlayer(id)} accessibilityRole="button" style={styles.card}><Text style={styles.value}>#{index + 1}  {playerName(career, id)}{id === career.heroId ? ' · You' : ''}</Text></Pressable>))}
      {section === 'results' && (tournament.awards.length === 0 ? <View style={styles.card}><Text style={styles.muted}>Final placements and points appear when the tournament is complete.</Text></View> : tournament.awards.map((award) => <Pressable key={award.playerId} onPress={() => onPlayer(award.playerId)} accessibilityRole="button" style={styles.card}><View style={styles.between}><View style={styles.grow}><Text style={styles.value}>{playerName(career, award.playerId)}</Text><Text style={styles.muted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={styles.value}>+{award.points} pts</Text></View></Pressable>))}
    </View>
  );
}

export function RankingsView({ career, onPlayer }: { career: Career; onPlayer: (id: string) => void }) {
  const rankings = getRankings(career);
  const hero = rankings.find((entry) => entry.player.id === career.heroId);
  return (
    <View style={styles.list}>
      <View style={styles.intro}><Text style={styles.eyebrow}>The tour</Text><Text style={styles.title}>World rankings</Text><Text style={styles.muted}>Points earned during the last 52 game weeks.</Text></View>
      {hero && <Pressable onPress={() => onPlayer(hero.player.id)} accessibilityRole="button" style={styles.card}><Text style={styles.eyebrow}>Your standing</Text><Text style={styles.sectionTitle}>#{hero.rank}  {hero.player.name}</Text><Text style={styles.muted}>{hero.points} points · {hero.player.country}</Text></Pressable>}
      {rankings.map(({ rank, player, points }) => (
        <Pressable key={player.id} onPress={() => onPlayer(player.id)} accessibilityRole="button" accessibilityLabel={`Rank ${rank}, ${player.name}, ${points} points`} style={styles.card}>
          <View style={styles.row}><Text style={styles.rank}>{rank}</Text><View style={styles.grow}><Text style={styles.value}>{player.name}{player.id === career.heroId ? ' · You' : ''}</Text><Text style={styles.muted}>{player.country}</Text></View><Text style={styles.value}>{points} pts</Text></View>
        </Pressable>
      ))}
    </View>
  );
}

export function PlayerView({ career, player, onBack }: { career: Career; player: Player; onBack: () => void }) {
  const entry = getRankings(career).find((item) => item.player.id === player.id);
  return (
    <View style={styles.list}>
      <Button onPress={onBack} style={{ alignSelf: 'flex-start' }}>‹ Back</Button>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{player.isHero ? 'Your player' : 'Player profile'}</Text>
        <Text style={styles.title}>{player.name}</Text>
        <Text style={styles.muted}>{player.country} · {player.age} years old</Text>
        <Text style={styles.value}>Rank #{entry?.rank ?? '–'} · {entry?.points ?? 0} points</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Core skills</Text>
        {(['technical', 'physical', 'mental'] as const).map((skill) => <View key={skill} style={styles.between}><Text style={styles.body}>{skill.charAt(0).toUpperCase() + skill.slice(1)}</Text><Text style={styles.statValue}>{player.skills[skill]}</Text></View>)}
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Ranking points</Text>
        <Text style={styles.muted}>Results from the current ranking period.</Text>
        {!entry?.awards.length && <Text style={styles.muted}>No ranking points earned yet.</Text>}
        {entry?.awards.map((award) => <View key={award.tournamentId} style={styles.between}><View style={styles.grow}><Text style={styles.value}>{career.tournaments.find((item) => item.id === award.tournamentId)?.name ?? 'Tournament'}</Text><Text style={styles.muted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={styles.value}>{award.points} pts</Text></View>)}
      </View>
    </View>
  );
}

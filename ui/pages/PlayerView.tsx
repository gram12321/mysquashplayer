import { CountryFlag } from '../components/CountryFlag';
import { matchRoundName, placementLabels, playerName } from '../utils/tournamentPresentation';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { getConditionStrengthAdjustment, getGameWins, getRankings, type Career, type Player } from '../../game/core';
import { colors, styles } from '../theme/styles';
import { conditionLabel, statColor } from '../utils/statPresentation';
import { formatMoney, formatGameDate } from '../utils/formatting';
import { playerStyles as local } from '../theme/styles';

export function PlayerView({ career, player, onMatch }: { career: Career; player: Player; onMatch: (tournamentId: string, matchId: string) => void }) {
  const entry = getRankings(career).find((item) => item.player.id === player.id);
  const matches = [
    ...career.tournaments.flatMap((tournament) => [...tournament.qualifyingRounds, ...tournament.rounds].flatMap((round) => round
      .filter((match) => match.winnerId && match.games.length > 0 && (match.player1Id === player.id || match.player2Id === player.id))
      .map((match) => ({ tournament, match, day: tournament.roundDays[match.round - 1] ?? tournament.startDay })))),
    ...career.friendlyMatches.filter(match => match.player1Id === player.id || match.player2Id === player.id)
      .map(match => ({ tournament: null, match, day: match.absoluteDay })),
  ].sort((a, b) => b.day - a.day || b.match.round - a.match.round);
  const victories = matches.filter(({ match }) => match.winnerId === player.id).length;
  return <View style={local.playerCard}>
      <View style={styles.between}><View style={styles.grow}><Text style={local.playerName}>{player.name}</Text><View style={local.countryRow}><CountryFlag country={player.country} /><Text style={local.playerMuted}>{player.country}</Text></View></View><View style={local.rankBadge}><Text style={local.rankBadgeText}>WR {entry?.rank ?? 'â€“'} | {(entry?.points ?? 0).toLocaleString()}</Text></View></View>
      <Text style={local.playerMuted}>{player.hometown}</Text>
      <View style={local.playerFacts}>
        <View style={local.fact}><Text style={local.playerMuted}>Age</Text><Text style={local.playerText}>âŒ› {player.age}</Text></View>
        <View style={local.fact}><Text style={local.playerMuted}>Ranking</Text><Text style={local.playerText}>ðŸ“ˆ WR {entry?.rank ?? 'â€“'}</Text></View>
        <View style={local.fact}><Text style={local.playerMuted}>Record</Text><Text style={local.playerText}>ðŸ“’ {victories}â€“{matches.length - victories}</Text></View>
        <View style={local.fact}><Text style={local.playerMuted}>Balance</Text><Text style={local.playerText}>{formatMoney(player.balance)}</Text></View>
      </View>
      {(['technical', 'physical', 'mental'] as const).map((skill) => <View key={skill} style={local.skillRow}>
        <View style={styles.between}><Text style={local.playerMuted}>{skill.charAt(0).toUpperCase() + skill.slice(1)}</Text><Text style={{ color: statColor(player.skills[skill]) }}>{Math.round(player.skills[skill] * 100)}%</Text></View>
        <View style={local.skillBar}><View style={[local.skillFill, { width: `${player.skills[skill] * 100}%`, backgroundColor: statColor(player.skills[skill]) }]} /></View>
      </View>)}
      <View style={local.conditionCards}>
        {([['âš¡', 'Energy', 'energy', player.condition.energy], ['ðŸ“ˆ', 'Form', 'form', player.condition.form], ['âœ¨', 'Morale', 'morale', player.condition.morale], ['ðŸ”¥', 'Match form', 'matchForm', player.condition.matchForm]] as const).map(([icon, label, key, value]) => <View key={label} style={local.conditionCard}><Text style={local.playerMuted}>{label}</Text><Text style={[local.conditionValue, { color: statColor(value) }]}>{icon} {Math.round(value * 100)}%</Text><Text style={local.playerMuted}>{conditionLabel(key, value)}</Text></View>)}
      </View>
      <Text style={local.playerMuted}>Match strength: {getConditionStrengthAdjustment(player) > 0 ? '+' : ''}{Math.round(getConditionStrengthAdjustment(player) * 1000) / 10} from condition</Text>
      <Text style={local.playerSection}>ðŸ“š  RECENT MATCHES</Text>
      {matches.length === 0 && <Text style={local.playerMuted}>No matches played yet.</Text>}
      {matches.slice(0, 5).map(({ tournament, match, day }) => {
        const first = match.player1Id === player.id;
        const wins = getGameWins(match);
        const won = match.winnerId === player.id;
        return <View key={match.id} accessibilityLabel={`Match against ${playerName(career, first ? match.player2Id : match.player1Id)}, ${won ? 'won' : 'lost'}`} style={[local.recentMatch, { borderLeftColor: won ? colors.accent : colors.error }]}>
          <View style={styles.grow}><Text style={local.playerValue}>{playerName(career, first ? match.player2Id : match.player1Id)}</Text><Text style={local.playerMuted}>{tournament?.name ?? 'Friendly'} Â· {tournament ? matchRoundName(tournament, match) : formatGameDate(day)}</Text></View>
          <Text style={[local.playerValue, { color: won ? colors.accent : colors.error }]}>{first ? wins.player1 : wins.player2}â€“{first ? wins.player2 : wins.player1}</Text>
                  </View>;
      })}
      <Text style={local.playerSection}>ðŸ†  RANKING POINTS</Text>
      {!entry?.awards.length && <Text style={local.playerMuted}>No ranking points earned yet.</Text>}
      {entry?.awards.map((award) => <View key={award.tournamentId} style={local.recentMatch}><View style={styles.grow}><Text style={local.playerValue}>{career.tournaments.find((item) => item.id === award.tournamentId)?.name ?? 'Tournament'}</Text><Text style={local.playerMuted}>{placementLabels[award.placement] ?? award.placement}</Text></View><Text style={local.playerValue}>+{award.points} pts</Text></View>)}
  </View>;
}


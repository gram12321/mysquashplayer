import { CountryFlag } from '../components/CountryFlag';
import { StatusBadge } from '../components/StatusBadge';
import { LatestResults, NextRound, TournamentActions } from './TournamentSummary';
import type { Commands } from '../utils/types';
import { allMatches, gameDay, participantName, placementLabels, playerName, roundName, slotName } from '../utils/tournamentPresentation';
import { localStyles as local } from '../theme/styles';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Chip, Text } from 'react-native-paper';
import { expectedNpcSignups, getGameWins, getRankings, getTournamentChampionPoints, hasFreeEventAccess, type Career, type Match, type Tournament } from '../../game/core';
import { styles } from '../theme/styles';
import { getMatchSlots } from '../utils/tournamentPresentation';
import { formatMoney } from '../utils/formatting';
import { MatchReport } from '../modals/MatchReport';

export function TournamentView({ career, tournament, commands, onPlayer, initialMatchId }: {
  career: Career; tournament: Tournament; commands: Commands; onBack: () => void; onPlayer: (id: string) => void; initialMatchId?: string;
}) {
  const initialMatch = allMatches(tournament).find((match) => match.id === initialMatchId) ?? null;
  const [roundIndex, setRoundIndex] = useState(0);
  const [section, setSection] = useState<'draw' | 'players' | 'results'>('draw');
  const [playerSort, setPlayerSort] = useState<'signup' | 'country' | 'name' | 'wr'>('wr');
  const [playerSortDescending, setPlayerSortDescending] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(initialMatch);
  const rounds = [...tournament.qualifyingRounds, ...tournament.rounds];
  const round = rounds[roundIndex] ?? [];
  useEffect(() => {
    if (initialMatch) { setRoundIndex(rounds.findIndex((matches) => matches.some((match) => match.id === initialMatch.id))); return; }
    const completedIndex = rounds.reduce((latest, matches, index) => matches.some((match) => match.winnerId !== null) ? index : latest, -1);
    if (completedIndex >= 0) setRoundIndex(completedIndex);
  }, [initialMatch, tournament.rounds, tournament.qualifyingRounds]);
  const awards = [...tournament.awards].sort((a, b) => b.points - a.points);
  const rankings = getRankings(career);
  const signupOutlook = tournament.status === 'upcoming' && career.absoluteDay >= tournament.registrationOpenDay
    && career.absoluteDay <= tournament.registrationCloseDay
    ? expectedNpcSignups(career.players, rankings.map(entry => entry.player.id), tournament, career.tournaments, career.absoluteDay) : null;
  const sortedApplications = [...tournament.applications].sort((a, b) => {
    const pa = career.players.find(p => p.id === a)!; const pb = career.players.find(p => p.id === b)!;
    const ra = rankings.find(r => r.player.id === a)?.rank ?? Number.MAX_SAFE_INTEGER;
    const rb = rankings.find(r => r.player.id === b)?.rank ?? Number.MAX_SAFE_INTEGER;
    const order = playerSort === 'signup' ? tournament.applicationDays[a] - tournament.applicationDays[b] || a.localeCompare(b)
      : playerSort === 'country' ? pa.country.localeCompare(pb.country) || pa.name.localeCompare(pb.name)
        : playerSort === 'name' ? pa.name.localeCompare(pb.name) : ra - rb || pa.name.localeCompare(pb.name);
    return playerSortDescending ? -order : order;
  });
  const sortPlayersBy = (key: 'signup' | 'country' | 'name' | 'wr') => {
    if (playerSort === key) setPlayerSortDescending(value => !value);
    else { setPlayerSort(key); setPlayerSortDescending(false); }
  };
  const renderTournamentPlayer = (id: string | null, showRankBadge = true) => {
    if (!id) return <Text style={[styles.body, styles.grow]}>Bye</Text>;
    const player = career.players.find((item) => item.id === id);
    const ranking = rankings.find((entry) => entry.player.id === id);
    const seed = tournament.seeds.indexOf(id) + 1;
    return <View style={[local.tournamentPlayer, styles.grow]}>
      {player && <CountryFlag country={player.country} />}
      <Text style={[styles.body, local.tournamentPlayerName]} numberOfLines={1}>{playerName(career, id)}{id === career.heroId ? ' · You' : ''}</Text>
      {seed > 0 && <Text style={local.seedBadge}>[{seed}]</Text>}
      {tournament.qualifyingEntrants.includes(id) && <Text style={local.seedBadge}>[Q]</Text>}
      {showRankBadge && ranking && <Text style={local.worldRankBadge}>WR #{ranking.rank}</Text>}
    </View>;
  };
  const hero = career.players.find((player) => player.id === career.heroId);
  const admission = tournament.directEntrants.includes(career.heroId) ? 'Accepted into main draw'
    : tournament.qualifyingEntrants.includes(career.heroId) ? 'Accepted into qualifying'
      : tournament.waitlist.includes(career.heroId) ? 'On waitlist'
        : tournament.applications.includes(career.heroId) ? 'Application submitted' : null;
  return <View style={styles.list}>
    <View style={styles.card}>
      <View style={styles.between}><Text style={[styles.sectionTitle, styles.grow]}>{tournament.name}</Text><StatusBadge tournament={tournament} /></View>
      <Text style={styles.muted}>{tournament.city}, {tournament.country} · {gameDay(tournament.startDay)}</Text>
      <Text style={styles.muted}>{tournament.tier} · {tournament.drawSize}-player main draw · up to {tournament.qualificationCapacity} qualifying entrants</Text>
      <Text style={styles.muted}>Registration {gameDay(tournament.registrationOpenDay)}–{gameDay(tournament.registrationCloseDay)} · Play {gameDay(tournament.startDay)}–{gameDay(tournament.endDay)}</Text>
      <Text style={styles.muted}>Entry {formatMoney(tournament.entryFee)} · Prize pool {formatMoney(tournament.prizePool)} · Prestige {tournament.prestige}</Text>
      <Text style={styles.muted}>Champion: {getTournamentChampionPoints(tournament)} ranking points · Prize shares depend on the final field.</Text>
      {hero && hasFreeEventAccess(hero, tournament) && <Text style={styles.value}>Low-balance access: a place is reserved for you if this event is oversubscribed.</Text>}
      {career.players.find((player) => player.id === career.heroId)?.country === tournament.country && <Text style={styles.value}>Home tournament</Text>}
      {career.players.find((player) => player.id === career.heroId)?.country === tournament.country && career.players.find((player) => player.id === career.heroId)?.hometown === tournament.city && <Text style={styles.value}>Home town</Text>}
      {admission && <Text style={styles.value}>{admission}</Text>}
      {tournament.championId && <Text style={styles.value}>Champion: {playerName(career, tournament.championId)}</Text>}
      <LatestResults career={career} tournament={tournament} onMatch={(matchId) => setSelectedMatch(allMatches(tournament).find((match) => match.id === matchId) ?? null)} />
      <NextRound career={career} tournament={tournament} />
      <TournamentActions career={career} tournament={tournament} commands={commands} />
    </View>
    <View style={styles.wrap}>
      {(['draw', 'players', 'results'] as const).map((value) => <Chip key={value} selected={section === value} onPress={() => setSection(value)}>{value === 'draw' ? 'Draw' : value === 'players' ? 'Players' : 'Results'}</Chip>)}
    </View>
    {section === 'draw' && (rounds.length === 0 ? <Text style={local.empty}>The draw appears when registration closes.</Text> : <>
      <View style={styles.wrap} accessibilityLabel="Tournament rounds">
        {rounds.map((_, index) => <Chip key={index} selected={roundIndex === index} onPress={() => setRoundIndex(index)}>{index < tournament.qualifyingRounds.length ? `Qualifying ${index + 1}` : roundName(tournament.rounds.length, index - tournament.qualifyingRounds.length)}</Chip>)}
      </View>
      <View style={styles.between}><Text style={styles.sectionTitle}>{roundIndex < tournament.qualifyingRounds.length ? `Qualifying round ${roundIndex + 1}` : roundName(tournament.rounds.length, roundIndex - tournament.qualifyingRounds.length)}</Text>{roundIndex >= tournament.qualifyingRounds.length && tournament.roundDays[roundIndex - tournament.qualifyingRounds.length] !== undefined && <Text style={styles.muted}>{gameDay(tournament.roundDays[roundIndex - tournament.qualifyingRounds.length])}</Text>}</View>
      {round.map((match, index) => {
        const wins = getGameWins(match);
        const slots = getMatchSlots(tournament, match);
        const isHeroMatch = slots.some(slot => slot.length === 1 && slot[0].kind === 'player' && slot[0].id === career.heroId);
        return <Pressable key={match.id} onPress={() => setSelectedMatch(match)} accessibilityRole="button" accessibilityLabel={`Match ${index + 1}: ${slotName(career, slots[0])} versus ${slotName(career, slots[1])}${match.winnerId ? ', completed' : ', pending'}`} style={[local.match, isHeroMatch && local.heroMatch]}>
          <View style={styles.between}><Text style={styles.eyebrow}>{isHeroMatch ? 'Your match' : `Match ${index + 1}`}</Text><Text style={styles.muted}>{match.winnerId ? (match.games.length ? 'Complete' : 'Bye') : 'Pending'}</Text></View>
          {slots.map((slot, playerIndex) => <View key={playerIndex} style={local.matchPlayer}>
            <View style={styles.grow}>{slot.map((participant, candidateIndex) => <View key={candidateIndex}>
              {candidateIndex > 0 && <Text style={styles.muted}>or</Text>}
              {participant.kind === 'player' ? renderTournamentPlayer(participant.id) : <Text style={styles.body}>{participantName(career, participant)}</Text>}
            </View>)}{slot.length === 1 && slot[0].kind === 'player' && match.winnerId === slot[0].id && <Text style={styles.winner}>{match.games.length ? 'Winner' : 'Advances'}</Text>}</View>
            {match.winnerId && match.games.length > 0 && <Text style={styles.value}>{playerIndex === 0 ? wins.player1 : wins.player2}</Text>}
          </View>)}
          {match.games.length > 0 && <Text style={styles.muted}>Games: {match.games.map((game) => `${game.player1}–${game.player2}`).join('  ·  ')}</Text>}
        </Pressable>;
      })}
    </>)}
    {section === 'players' && signupOutlook && <View>
      <Text style={styles.sectionTitle}>Signup outlook</Text>
      <Text style={styles.muted}>Eligible players who currently prefer this event; their choices may change as fields and conditions change.</Text>
      {(['Highly expected', 'Expected', 'Considering', 'Might sign up'] as const).map((label, index) => signupOutlook[index].length > 0 && <View key={label} style={styles.card}><Text style={styles.eyebrow}>{label}</Text>{signupOutlook[index].map(({ player }) => <Pressable key={player.id} onPress={() => onPlayer(player.id)} accessibilityRole="button" accessibilityLabel={`View ${player.name}, ${player.hometown}`} style={local.listRow}><View style={styles.grow}>{renderTournamentPlayer(player.id)}<Text style={styles.muted}>{player.hometown}</Text></View></Pressable>)}</View>)}
    </View>}
    {section === 'players' && <><View style={local.playerTableHeader}>{([['signup', 'Signup', local.tableCol], ['country', 'Country', local.tableCountry], ['name', 'Name', local.tableName], ['wr', 'WR', local.tableRank]] as const).map(([key, label, style]) => <Pressable key={key} onPress={() => sortPlayersBy(key)} accessibilityRole="button" accessibilityLabel={`Sort by ${label}${playerSort === key ? playerSortDescending ? ', descending' : ', ascending' : ''}`} style={style}><Text style={[local.tableHeaderText, playerSort === key && local.tableHeaderSelected]}>{label}{playerSort === key ? playerSortDescending ? ' ↓' : ' ↑' : ''}</Text></Pressable>)}</View>{sortedApplications.map((id) => { const player = career.players.find(p => p.id === id)!; const rank = rankings.find(r => r.player.id === id)?.rank; return <Pressable key={id} onPress={() => onPlayer(id)} accessibilityRole="button" accessibilityLabel={playerName(career, id)} style={local.playerTableRow}><Text numberOfLines={1} style={local.tableCol}>{gameDay(tournament.applicationDays[id])}</Text><Text numberOfLines={1} style={local.tableCountry}>{player.country}</Text><View style={local.tableName}>{renderTournamentPlayer(id, false)}</View><View style={local.tableRank}><Text numberOfLines={1} style={local.worldRankBadge}>{rank ? `WR #${rank}` : 'WR –'}</Text></View></Pressable>; })}</>}
    {section === 'results' && (awards.length === 0 ? <Text style={local.empty}>Final placements and points appear when the tournament is complete.</Text> : awards.map((award) => <Pressable key={award.playerId} onPress={() => onPlayer(award.playerId)} accessibilityRole="button" accessibilityLabel={`${playerName(career, award.playerId)}, ${placementLabels[award.placement] ?? award.placement}, ${award.points} points`} style={local.listRow}><View style={styles.grow}>{renderTournamentPlayer(award.playerId)}<Text style={styles.muted}>{placementLabels[award.placement] ?? award.placement} · {formatMoney(tournament.prizeAwards[award.playerId] ?? 0)}</Text></View><Text style={styles.value}>+{award.points} pts</Text></Pressable>))}
    <MatchReport career={career} tournament={tournament} match={selectedMatch} onDismiss={() => setSelectedMatch(null)} onPlayer={onPlayer} />
  </View>;
}


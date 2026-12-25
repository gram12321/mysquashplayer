import { StatusBadge } from '../components/StatusBadge';
import { gameDay, getHeroRelevantTournamentIds, playerName } from '../utils/tournamentPresentation';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';
import { type Career } from '../../game/core';
import { styles, localStyles as local } from '../theme/styles';
import { formatMoney } from '../utils/formatting';

export function CalendarView({ career, onTournament }: { career: Career; onTournament: (id: string) => void }) {
  const [relevantOnly, setRelevantOnly] = useState(false);
  const active = career.tournaments.filter((item) => item.status === 'inProgress');
  const relevantIds = getHeroRelevantTournamentIds(career);
  const upcoming = career.tournaments.filter((item) => item.status === 'upcoming').sort((a, b) => a.startDay - b.startDay);
  const future = relevantOnly ? upcoming.filter(item => relevantIds.has(item.id)) : upcoming;
  const past = career.tournaments.filter((item) => item.status === 'completed' || item.status === 'cancelled').reverse();
  const groups = [{ label: 'In progress', tournaments: active }, { label: 'Coming up', tournaments: future }, { label: 'Past events', tournaments: past }];
  return <View style={styles.list}>
    <View style={styles.intro}><Text style={styles.title}>Tour calendar</Text><Text style={styles.muted}>Current, upcoming and past tournaments.</Text></View>
    <View style={local.calendarFilters} accessibilityRole="radiogroup" accessibilityLabel="Upcoming tournament filter">
      {[{ label: 'All upcoming', value: false }, { label: 'Relevant only', value: true }].map(option => <Pressable key={option.label} onPress={() => setRelevantOnly(option.value)} accessibilityRole="radio" accessibilityState={{ selected: relevantOnly === option.value }} style={[local.calendarFilter, relevantOnly === option.value && local.calendarFilterSelected]}>
        <Text style={relevantOnly === option.value ? local.calendarFilterSelectedText : local.calendarFilterText}>{option.label}</Text>
      </Pressable>)}
    </View>
    {groups.filter((group) => group.tournaments.length > 0).map((group) => <View key={group.label} style={local.group}>
      <Text style={styles.eyebrow}>{group.label}</Text>
      {group.tournaments.map((tournament) => <Pressable key={tournament.id} onPress={() => onTournament(tournament.id)} accessibilityRole="button" accessibilityLabel={`View ${tournament.name}, ${gameDay(tournament.startDay)}`} style={local.listRow}>
        <View style={local.date}><Text style={styles.eyebrow}>DATE</Text><Text style={styles.value}>{gameDay(tournament.startDay)}</Text></View>
        <View style={styles.grow}><Text style={styles.value}>{tournament.name}</Text><Text style={styles.muted}>{tournament.city}, {tournament.country} Â· {tournament.tier} Â· {tournament.drawSize} draw</Text><Text style={styles.muted}>{gameDay(tournament.startDay)}â€“{gameDay(tournament.endDay)} Â· Fee {formatMoney(tournament.entryFee)}</Text>        {tournament.championId && <Text style={styles.muted}>Champion: {playerName(career, tournament.championId)}</Text>}{tournament.status === 'upcoming' && relevantIds.has(tournament.id) && <Text style={local.calendarRelevance}>Relevant for you</Text>}</View>
        <StatusBadge tournament={tournament} />
      </Pressable>)}
    </View>)}
  </View>;
}


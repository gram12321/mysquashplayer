import { View } from 'react-native';
import { Text } from 'react-native-paper';
import type { Tournament } from '../../game/core';
import { styles } from '../theme/styles';

export function StatusBadge({ tournament }: { tournament: Tournament }) {
  const label = tournament.status === 'upcoming' ? 'Upcoming' : tournament.status === 'inProgress' ? 'In progress' : tournament.status === 'cancelled' ? 'Cancelled' : 'Completed';
  return <View style={styles.badge}><Text style={styles.badgeText}>{label}</Text></View>;
}

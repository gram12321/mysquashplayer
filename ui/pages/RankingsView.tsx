import { Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';
import { getRankings, type Career } from '../../game/core';
import { styles } from '../theme/styles';
import { rankingsStyles as local } from '../theme/styles';

export function RankingsView({ career, onPlayer }: { career: Career; onPlayer: (id: string) => void }) {
  const rankings = getRankings(career);
  const hero = rankings.find((entry) => entry.player.id === career.heroId);
  return <View style={styles.list}>
    <View style={styles.intro}><Text style={styles.eyebrow}>The tour</Text><Text style={styles.title}>World rankings</Text><Text style={styles.muted}>Points earned during the recent ranking period.</Text></View>
    {hero && <Pressable onPress={() => onPlayer(hero.player.id)} accessibilityRole="button" style={styles.card}><Text style={styles.eyebrow}>Your standing</Text><View style={styles.between}><View style={styles.grow}><Text style={styles.sectionTitle}>{hero.player.name}</Text><Text style={styles.muted}>{hero.points} points Â· {hero.player.country}</Text></View><Text style={styles.statValue}>#{hero.rank}</Text></View></Pressable>}
    {rankings.map(({ rank, player, points }) => <Pressable key={player.id} onPress={() => onPlayer(player.id)} accessibilityRole="button" accessibilityLabel={`Rank ${rank}, ${player.name}, ${points} points`} style={[local.listRow, player.id === career.heroId && local.heroMatch]}>
      <Text style={styles.rank}>{rank}</Text><View style={styles.grow}><Text style={styles.value}>{player.name}{player.id === career.heroId ? ' Â· You' : ''}</Text><Text style={styles.muted}>{player.country}</Text></View><Text style={styles.value}>{points} pts</Text>
    </Pressable>)}
  </View>;
}


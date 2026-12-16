import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Dialog, Icon, IconButton, Menu, Portal, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { careerStore, useCareerStore } from '../game';
import { DAYS_PER_WEEK, WEEKS_PER_SEASON, getGameWins, type HeroInput } from '../game/core';
import { CalendarView, HomeView, PlayerView, RankingsView, TournamentView } from './CareerViews';
import { HeroForm } from './HeroForm';
import { formatEuro, formatGameDate } from './formatting';
import { colors, styles } from './styles';

type Screen = 'start' | 'create' | 'home' | 'calendar' | 'tournament' | 'rankings' | 'player' | 'profile' | 'inbox' | 'admin';
type Route = { screen: Screen; id?: string; matchId?: string };

const navigation = [
  { label: 'Today', screen: 'home', icon: 'home-outline' },
  { label: 'Tour', screen: 'calendar', icon: 'trophy-outline' },
  { label: 'Rankings', screen: 'rankings', icon: 'format-list-numbered' },
  { label: 'Player', screen: 'player', icon: 'account-outline' },
] as const;

export function CareerApp() {
  const store = useCareerStore((state) => state);
  const { career, status, busy, error } = store;
  const [routes, setRoutes] = useState<Route[]>([{ screen: 'start' }]);
  const [dialog, setDialog] = useState<'replace' | 'reset' | 'admin-reset' | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [cardPlayerId, setCardPlayerId] = useState<string | null>(null);
  const adminAvailable = Platform.OS === 'web' && typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const route = routes[routes.length - 1];
  const screen = route.screen === 'admin' && !adminAvailable ? 'start' : route.screen;

  function setScreen(next: Screen) { setRoutes([{ screen: next }]); }
  function goBack() {
    if (routes.length > 1) setRoutes((current) => current.slice(0, -1));
    else if (screen === 'create') setScreen('start');
    else setScreen('home');
  }

  useEffect(() => { void careerStore.getState().initialize(); }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cardPlayerId) { setCardPlayerId(null); return true; }
      if (dialog) { setDialog(null); return true; }
      if (screen === 'start') return false;
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [screen, routes, dialog, cardPlayerId]);

  function openTournament(id: string, matchId?: string) {
    setRoutes((current) => [...current, { screen: 'tournament', id, matchId }]);
  }

  function openPlayer(id: string) {
    setCardPlayerId(id);
  }

  async function createCareer(input: HeroInput) {
    await store.newCareer(input);
    const after = careerStore.getState();
    if (!after.error && after.career) setScreen('home');
  }

  async function resetCareer() {
    setDialog(null);
    await store.resetCareer();
    if (!careerStore.getState().error) setScreen('start');
  }

  const commands = {
    busy,
    setTournamentEntry: (id: string, enter: boolean) => { void store.setTournamentEntry(id, enter); },
    advanceDay: () => { void store.advanceDay(); },
  };

  const tournament = career?.tournaments.find((item) => item.id === route.id);
  const player = career?.players.find((item) => item.id === (screen === 'player' ? career.heroId : route.id));
  const cardPlayer = career?.players.find((item) => item.id === cardPlayerId);
  const playing = career && screen !== 'start' && screen !== 'create' && screen !== 'admin';
  const detail = screen === 'tournament' || screen === 'profile' || screen === 'inbox' || screen === 'admin';
  const unread = career?.notifications.filter((item) => !item.read).length ?? 0;
  const title = screen === 'home' ? 'Today' : screen === 'calendar' ? 'Tour' : screen === 'rankings' ? 'Rankings' : screen === 'player' ? 'Player' : screen === 'tournament' ? 'Tournament' : screen === 'profile' ? 'Player profile' : screen === 'inbox' ? 'Updates' : screen === 'admin' ? 'Admin Dashboard' : screen === 'create' ? 'Create player' : 'MySquashPlayer';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={shell.header}>
        {(detail || screen === 'create') && <IconButton icon="arrow-left" accessibilityLabel="Go back" onPress={goBack} />}
        <View style={styles.grow}>
          <Text style={shell.headerTitle}>{title}</Text>
          {career && playing && <Text style={shell.headerMeta}>{formatGameDate(career.absoluteDay, career.week)}</Text>}
          {career && playing && <Text style={shell.headerMeta}>Balance {formatEuro(career.players.find((item) => item.id === career.heroId)?.balance ?? 0)}</Text>}
        </View>
        {playing && screen !== 'inbox' && <View>
          <IconButton icon={unread ? 'bell-badge-outline' : 'bell-outline'} accessibilityLabel={unread ? `Updates, ${unread} unread` : 'Updates'} onPress={() => setRoutes((current) => [...current, { screen: 'inbox' }])} />
          {unread > 0 && <View pointerEvents="none" style={shell.unread}><Text style={shell.unreadText}>{unread > 99 ? '99+' : unread}</Text></View>}
        </View>}
        {playing && <IconButton icon="skip-next" accessibilityLabel="Advance one day" disabled={busy} onPress={commands.advanceDay} />}
        {adminAvailable && <Menu visible={menuVisible} onDismiss={() => setMenuVisible(false)} anchor={<IconButton icon="dots-vertical" accessibilityLabel="App menu" onPress={() => setMenuVisible(true)} />}>
          {playing && <Menu.Item title="Manage career" onPress={() => { setMenuVisible(false); setScreen('start'); }} />}
          <Menu.Item title="Admin Dashboard" leadingIcon="shield-crown-outline" onPress={() => { setMenuVisible(false); setRoutes((current) => [...current, { screen: 'admin' }]); }} />
        </Menu>}
        {!adminAvailable && playing && <Menu visible={menuVisible} onDismiss={() => setMenuVisible(false)} anchor={<IconButton icon="dots-vertical" accessibilityLabel="Career menu" onPress={() => setMenuVisible(true)} />}>
          <Menu.Item title="Manage career" onPress={() => { setMenuVisible(false); setScreen('start'); }} />
        </Menu>}
      </View>
      {error && <View style={[styles.card, styles.error, { marginHorizontal: 16, marginTop: 10 }]} accessibilityRole="alert">
        <Text style={styles.errorText}>{error}</Text>
        {status !== 'error' && <Button onPress={store.clearError} compact style={{ alignSelf: 'flex-start' }}>Dismiss</Button>}
      </View>}
      {busy && status !== 'loading' && <ActivityIndicator accessibilityLabel="Saving" style={{ padding: 6 }} />}
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {status === 'loading' && <View style={styles.intro}><ActivityIndicator accessibilityLabel="Loading career" /><Text style={styles.muted}>Loading your career…</Text></View>}
        {status === 'error' && <View style={styles.card}>
          <Text style={styles.sectionTitle}>Unable to load career</Text>
          <Text style={styles.muted}>You can retry or deliberately reset the local save. Resetting removes the saved career.</Text>
          <Button mode="contained" buttonColor={colors.accent} disabled={busy} onPress={() => { void store.initialize(); }}>Retry</Button>
          <Button mode="outlined" disabled={busy} onPress={() => setDialog('reset')}>Reset local save</Button>
        </View>}
      {status === 'ready' && screen === 'admin' && adminAvailable && <View style={styles.list}>
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>Local development tools</Text>
          <Text style={styles.title}>Admin Dashboard</Text>
          <Text style={styles.muted}>Available only when this app is opened from localhost in a web browser.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>CAREER SAVE</Text>
          <Text style={styles.sectionTitle}>{career ? 'Career exists' : 'No saved career'}</Text>
          {career && <Text style={styles.muted}>{formatGameDate(career.absoluteDay, career.week)}</Text>}
          <Button mode="outlined" textColor={colors.error} disabled={busy || !career} onPress={() => setDialog('admin-reset')}>Reset game</Button>
          <Text style={styles.muted}>Permanently deletes the current local career and returns to player creation.</Text>
        </View>
      </View>}
      {status === 'ready' && screen === 'start' && <View style={styles.list}>
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>Build your place on the tour</Text>
            <Text style={styles.title}>Your squash career awaits.</Text>
            <Text style={styles.muted}>Create a player, enter tournaments, follow the draw and make your way up the world rankings.</Text>
          </View>
          {career && <View style={styles.card}>
            <Text style={styles.eyebrow}>Saved career</Text>
            <Text style={styles.sectionTitle}>{career.players.find((item) => item.id === career.heroId)?.name}</Text>
            <Text style={styles.muted}>Season {career.season} · Week {career.week}</Text>
            <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} disabled={busy} onPress={() => setScreen('home')}>Continue career</Button>
          </View>}
          <Button mode={career ? 'outlined' : 'contained'} style={styles.button} contentStyle={styles.buttonContent} buttonColor={career ? undefined : colors.accent} disabled={busy} onPress={() => career ? setDialog('replace') : setScreen('create')}>New career</Button>
        </View>}
        {status === 'ready' && screen === 'create' && <HeroForm busy={busy} onCancel={() => { store.clearError(); setScreen('start'); }} onCreate={(input) => { void createCareer(input); }} />}
        {status === 'ready' && career && screen === 'home' && <HomeView career={career} commands={commands} onTournament={openTournament} onPlayer={openPlayer} onInbox={() => setRoutes((current) => [...current, { screen: 'inbox' }])} />}
        {status === 'ready' && career && screen === 'calendar' && <CalendarView career={career} onTournament={openTournament} />}
        {status === 'ready' && career && screen === 'tournament' && tournament && <TournamentView key={`${tournament.id}-${route.matchId ?? ''}`} career={career} tournament={tournament} initialMatchId={route.matchId} commands={commands} onBack={goBack} onPlayer={openPlayer} />}
        {status === 'ready' && career && screen === 'rankings' && <RankingsView career={career} onPlayer={openPlayer} />}
        {status === 'ready' && career && (screen === 'player' || screen === 'profile') && player && <PlayerView career={career} player={player} onMatch={openTournament} />}
        {status === 'ready' && career && screen === 'inbox' && <View style={styles.list}>
          <View style={styles.between}><Text style={styles.sectionTitle}>Tour updates</Text>{unread > 0 && <Button disabled={busy} onPress={() => { void store.markAllNotificationsRead(); }}>Mark all read</Button>}</View>
          <Text style={styles.muted}>Draws, your matches and tournament outcomes, newest first.</Text>
          {career.notifications.length === 0 && <View style={styles.card}><Text style={styles.muted}>Your updates will appear here as your career progresses.</Text></View>}
          {[...career.notifications].reverse().map((notification) => {
            const event = career.tournaments.find((item) => item.id === notification.tournamentId);
            const match = event ? [...event.qualifyingRounds.flat(), ...event.rounds.flat()].find((item) => item.id === notification.matchId) : undefined;
            const heroWon = match?.winnerId === career.heroId;
            const wins = match && getGameWins(match);
            const score = match && wins ? (match.player1Id === career.heroId ? `${wins.player1}–${wins.player2}` : `${wins.player2}–${wins.player1}`) : '';
            const label = notification.type === 'draw' ? 'Draw ready' : notification.type === 'missedEntry' ? 'Entry missed' : notification.type === 'heroMatch' ? `${heroWon ? 'Match won' : 'Match lost'} - ${score}`
              : notification.type === 'admitted' ? 'Application accepted' : notification.type === 'rejected' ? 'Application unsuccessful' : notification.type === 'waitlisted' ? 'Placed on waitlist'
                : notification.type === 'fee' ? 'Entry fee charged'
                  : notification.type === 'prize' ? `Prize money - ${formatEuro(event?.prizeAwards[career.heroId] ?? 0)}`
                    : notification.type === 'cancelled' ? 'Tournament cancelled' : 'Tournament complete';
            const day = notification.absoluteDay - 1;
            const daysPerSeason = DAYS_PER_WEEK * WEEKS_PER_SEASON;
            return <Pressable key={notification.id} accessibilityRole="button" accessibilityLabel={`${label}, ${event?.name ?? 'tournament'}${notification.read ? '' : ', unread'}`} style={[styles.card, !notification.read && shell.unreadCard]} disabled={busy} onPress={() => {
              void (async () => {
                if (!notification.read) await store.markNotificationRead(notification.id);
                if (event) openTournament(event.id, notification.matchId ?? undefined);
              })();
            }}>
              <View style={styles.between}><Text style={styles.value}>{label}</Text>{!notification.read && <Text style={styles.eyebrow}>NEW</Text>}</View>
              <Text style={styles.body}>{event?.name ?? 'Tournament'}</Text>
              <Text style={styles.muted}>{formatGameDate(notification.absoluteDay, Math.floor((day % daysPerSeason) / DAYS_PER_WEEK) + 1)}</Text>
            </Pressable>;
          })}
        </View>}
      </ScrollView>
      {playing && <View style={shell.navigation} accessibilityLabel="Career navigation">
        {navigation.map((item) => {
          const selected = screen === item.screen;
          return <Pressable key={item.screen} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={item.label} onPress={() => setScreen(item.screen)} style={shell.tab}>
            <Icon source={item.icon} size={22} color={selected ? colors.accent : colors.muted} />
            <Text style={[shell.tabLabel, selected && shell.tabSelected]}>{item.label}</Text>
          </Pressable>;
        })}
      </View>}
      <Portal>
        {career && cardPlayer && <Dialog visible onDismiss={() => setCardPlayerId(null)} style={shell.playerDialog}>
          <View style={shell.playerDialogHeader}><Text style={shell.playerDialogTitle}>Player card</Text><IconButton icon="close" iconColor={colors.ink} accessibilityLabel="Close player card" onPress={() => setCardPlayerId(null)} /></View>
          <ScrollView contentContainerStyle={shell.playerDialogContent}><PlayerView career={career} player={cardPlayer} onMatch={(tournamentId, matchId) => { setCardPlayerId(null); openTournament(tournamentId, matchId); }} /></ScrollView>
        </Dialog>}
        <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
          <Dialog.Title>{dialog === 'replace' ? 'Start a new career?' : dialog === 'admin-reset' ? 'Reset game?' : 'Reset local save?'}</Dialog.Title>
          <Dialog.Content><Text>{dialog === 'replace' ? 'Creating a new career will replace your existing save. You can still cancel on the creation screen.' : 'This permanently removes the local saved career. This cannot be undone.'}</Text></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialog(null)}>Cancel</Button>
            <Button onPress={() => {
              if (dialog === 'replace') { setDialog(null); setScreen('create'); }
              else { void resetCareer(); }
            }}>{dialog === 'replace' ? 'Continue' : 'Reset'}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const shell = StyleSheet.create({
  playerDialog: { width: '90%', maxWidth: 520, maxHeight: '85%', alignSelf: 'center', backgroundColor: colors.surface, borderRadius: 12 },
  playerDialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 24 },
  playerDialogTitle: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  playerDialogContent: { paddingHorizontal: 4, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 62, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background },
  headerTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  headerMeta: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.8, marginTop: 2 },
  navigation: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  tab: { flex: 1, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  tabSelected: { color: colors.accent, fontWeight: '800' },
  unread: { position: 'absolute', right: 2, top: 2, minWidth: 18, height: 18, paddingHorizontal: 3, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  unreadText: { color: colors.background, fontSize: 10, fontWeight: '800' },
  unreadCard: { borderColor: colors.accent },
});

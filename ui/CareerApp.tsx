import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { ActivityIndicator, Button, Chip, Dialog, Portal, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { careerStore, useCareerStore } from '../game';
import type { HeroInput } from '../game/core';
import { CalendarView, HomeView, PlayerView, RankingsView, TournamentView } from './CareerViews';
import { HeroForm } from './HeroForm';
import { colors, styles } from './styles';

type Screen = 'start' | 'create' | 'home' | 'calendar' | 'tournament' | 'rankings' | 'player';

export function CareerApp() {
  const store = useCareerStore((state) => state);
  const { career, status, busy, error } = store;
  const [screen, setScreen] = useState<Screen>('start');
  const [selectedTournament, setSelectedTournament] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [playerBack, setPlayerBack] = useState<Screen>('home');
  const [dialog, setDialog] = useState<'replace' | 'reset' | null>(null);

  useEffect(() => { void careerStore.getState().initialize(); }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dialog) { setDialog(null); return true; }
      if (screen === 'start') return false;
      if (screen === 'player') setScreen(playerBack);
      else if (screen === 'tournament') setScreen('calendar');
      else if (screen === 'create') setScreen('start');
      else setScreen('home');
      return true;
    });
    return () => subscription.remove();
  }, [screen, playerBack, dialog]);

  function openTournament(id: string) {
    setSelectedTournament(id);
    setScreen('tournament');
  }

  function openPlayer(id: string) {
    setSelectedPlayer(id);
    setPlayerBack(screen === 'player' ? 'home' : screen);
    setScreen('player');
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

  async function advance() {
    await store.advanceToNextEvent();
    if (!careerStore.getState().error) setScreen('home');
  }

  const commands = {
    busy,
    startTournament: (enterHero: boolean) => { void store.startTournament(enterHero); },
    simulateNextRound: () => { void store.simulateNextRound(); },
    simulateTournament: () => { void store.simulateTournament(); },
    advanceToNextEvent: () => { void advance(); },
  };

  const tournament = career?.tournaments.find((item) => item.id === selectedTournament);
  const player = career?.players.find((item) => item.id === selectedPlayer);
  const playing = career && screen !== 'start' && screen !== 'create';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.headerEyebrow}>SQUASH CAREER</Text>
        <Text style={styles.headerTitle}>MySquashPlayer</Text>
        <Text style={styles.headerSubtitle}>{career ? `Season ${career.season}  ·  Week ${career.week}` : 'Your career starts here'}</Text>
      </View>
      {playing && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.nav} accessibilityLabel="Career navigation">
        {([
          { label: 'Home', screen: 'home' },
          { label: 'Calendar', screen: 'calendar' },
          { label: 'Rankings', screen: 'rankings' },
          { label: 'My player', screen: 'player' },
          { label: 'Career', screen: 'start' },
        ] as const).map((item) => <Chip key={item.label} selected={screen === item.screen || (item.screen === 'calendar' && screen === 'tournament')} onPress={() => {
          if (item.screen === 'player') openPlayer(career.heroId);
          else setScreen(item.screen);
        }}>{item.label}</Chip>)}
      </ScrollView>}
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
        {status === 'ready' && career && screen === 'home' && <HomeView career={career} commands={commands} onTournament={openTournament} onPlayer={openPlayer} />}
        {status === 'ready' && career && screen === 'calendar' && <CalendarView career={career} onTournament={openTournament} />}
        {status === 'ready' && career && screen === 'tournament' && tournament && <TournamentView key={tournament.id} career={career} tournament={tournament} commands={commands} onBack={() => setScreen('calendar')} onPlayer={openPlayer} />}
        {status === 'ready' && career && screen === 'rankings' && <RankingsView career={career} onPlayer={openPlayer} />}
        {status === 'ready' && career && screen === 'player' && player && <PlayerView career={career} player={player} onBack={() => setScreen(playerBack)} />}
      </ScrollView>
      <Portal>
        <Dialog visible={dialog !== null} onDismiss={() => setDialog(null)}>
          <Dialog.Title>{dialog === 'replace' ? 'Start a new career?' : 'Reset local save?'}</Dialog.Title>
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

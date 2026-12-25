import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, Dialog, IconButton, Portal, Text, TextInput } from 'react-native-paper';

import { COUNTRIES, PLAYER_HOMETOWNS, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN, HERO_SKILL_TOTAL, getRemainingSkillPoints, type HeroInput } from '../../game/core';
import { colors, styles } from '../theme/styles';

type Skill = keyof HeroInput['skills'];
const skillNames: { key: Skill; label: string; description: string }[] = [
  { key: 'technical', label: 'Technical', description: 'Technique and accuracy' },
  { key: 'physical', label: 'Physical', description: 'Physical ability' },
  { key: 'mental', label: 'Mental', description: 'Focus and composure' },
];

export function HeroForm({ busy, onCancel, onCreate }: {
  busy: boolean;
  onCancel: () => void;
  onCreate: (input: HeroInput) => void;
}) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('18');
  const [country, setCountry] = useState<string>(COUNTRIES[0]);
  const [hometown, setHometown] = useState<string>(PLAYER_HOMETOWNS[COUNTRIES[0]][0]);
  const [skills, setSkills] = useState<HeroInput['skills']>({ technical: 0.5, physical: 0.5, mental: 0.5 });
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [hometownPickerOpen, setHometownPickerOpen] = useState(false);
  const hometowns = PLAYER_HOMETOWNS[country as keyof typeof PLAYER_HOMETOWNS];
  const [trackWidths, setTrackWidths] = useState<Partial<Record<Skill, number>>>({});
  const remaining = Math.round(getRemainingSkillPoints(skills) * 100);
  const matchingCountries = COUNTRIES.filter((item) => item.toLowerCase().includes(countrySearch.trim().toLowerCase()));

  const setSkill = (skill: Skill, value: number) => {
    if (!Number.isFinite(value)) return;
    setSkills((current) => ({
      ...current,
      [skill]: Math.min(HERO_SKILL_MAX, Math.max(HERO_SKILL_MIN, Math.round(value * 100) / 100)),
    }));
  };

  const changeSkill = (skill: Skill, amount: number) => {
    setSkills((current) => ({
      ...current,
      [skill]: Math.min(HERO_SKILL_MAX, Math.max(HERO_SKILL_MIN, Math.round(current[skill] * 100 + amount) / 100)),
    }));
  };

  return (
    <View style={styles.list}>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>Your career starts here</Text>
        <Text style={styles.title}>Create your player</Text>
        <Text style={styles.muted}>Choose your identity and starting skills before joining the tour.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Player details</Text>
        <TextInput mode="outlined" label="Name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={60} disabled={busy} />
        <TextInput mode="outlined" label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" maxLength={2} disabled={busy} />
        <Text style={styles.muted}>Starting age: {HERO_AGE_MIN}â€“{HERO_AGE_MAX}.</Text>
        <Button mode="outlined" icon="chevron-down" contentStyle={styles.buttonContent} disabled={busy} onPress={() => { setCountrySearch(''); setCountryPickerOpen(true); }} accessibilityLabel={`Country: ${country}. Change country`}>
          {country}
        </Button>
        <Button mode="outlined" icon="chevron-down" contentStyle={styles.buttonContent} disabled={busy} onPress={() => setHometownPickerOpen(true)} accessibilityLabel={`Hometown: ${hometown}. Change hometown`}>
          {hometown}
        </Button>
      </View>
      <View style={styles.card}>
        <View style={styles.between}>
          <Text style={styles.sectionTitle}>Core skills</Text>
          <View style={styles.badge}><Text style={styles.badgeText}>{remaining < 0 ? `${-remaining} over` : `${remaining} left`}</Text></View>
        </View>
        <Text style={styles.muted}>Allocate {Math.round(HERO_SKILL_TOTAL * 100)} points. Each skill can start between {Math.round(HERO_SKILL_MIN * 100)} and {Math.round(HERO_SKILL_MAX * 100)}.</Text>
        <Text style={styles.muted}>For now, matches use the average of these three skills. Starting distributions with the same total have the same match strength.</Text>
        {skillNames.map(({ key, label, description }) => (
          <View key={key} style={styles.skillBlock}>
            <View style={styles.between}>
              <View style={styles.grow}>
                <Text style={styles.value}>{label}</Text>
                <Text style={styles.muted}>{description}</Text>
              </View>
              <Text style={styles.statValue}>{Math.round(skills[key] * 100)}</Text>
            </View>
            <View style={styles.row}>
              <IconButton icon="minus" size={18} mode="outlined" onPress={() => changeSkill(key, -1)} disabled={busy || skills[key] <= HERO_SKILL_MIN} accessibilityLabel={`Decrease ${label}`} />
              <Pressable
                style={[styles.grow, styles.skillTrackTouch]}
                disabled={busy}
                accessibilityRole="adjustable"
                accessibilityLabel={label}
                accessibilityHint="Swipe up or down to adjust by one point, or tap the track."
                accessibilityValue={{ min: Math.round(HERO_SKILL_MIN * 100), max: Math.round(HERO_SKILL_MAX * 100), now: Math.round(skills[key] * 100) }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={({ nativeEvent }) => {
                  if (nativeEvent.actionName === 'increment') changeSkill(key, 1);
                  if (nativeEvent.actionName === 'decrement') changeSkill(key, -1);
                }}
                onLayout={({ nativeEvent }) => setTrackWidths((current) => ({ ...current, [key]: nativeEvent.layout.width }))}
                onPress={({ nativeEvent }) => {
                  const width = trackWidths[key];
                  if (width && Number.isFinite(nativeEvent.locationX)) {
                    setSkill(key, HERO_SKILL_MIN + (nativeEvent.locationX / width) * (HERO_SKILL_MAX - HERO_SKILL_MIN));
                  }
                }}
              >
                <View pointerEvents="none" style={styles.skillTrack}>
                  <View style={[styles.skillTrackFill, { width: `${((skills[key] - HERO_SKILL_MIN) / (HERO_SKILL_MAX - HERO_SKILL_MIN)) * 100}%` }]} />
                </View>
                <View pointerEvents="none" style={[styles.skillThumb, { left: `${((skills[key] - HERO_SKILL_MIN) / (HERO_SKILL_MAX - HERO_SKILL_MIN)) * 100}%` }]} />
              </Pressable>
              <IconButton icon="plus" size={18} mode="outlined" onPress={() => changeSkill(key, 1)} disabled={busy || skills[key] >= HERO_SKILL_MAX} accessibilityLabel={`Increase ${label}`} />
            </View>
          </View>
        ))}
      </View>
      <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} loading={busy} disabled={busy} onPress={() => onCreate({ name, country, hometown, age: Number(age), skills })}>Create career</Button>
      <Button disabled={busy} onPress={onCancel}>Back</Button>
      <Portal>
        <Dialog visible={countryPickerOpen} onDismiss={() => setCountryPickerOpen(false)}>
          <Dialog.Title>Choose country</Dialog.Title>
          <Dialog.Content>
            <TextInput mode="outlined" label="Search countries" value={countrySearch} onChangeText={setCountrySearch} autoCapitalize="none" />
            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {matchingCountries.map((item) => (
                <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === country }} accessibilityLabel={`${item}${item === country ? ', selected' : ''}`} style={styles.countryOption} onPress={() => { setCountry(item); setHometown(PLAYER_HOMETOWNS[item][0]); setCountryPickerOpen(false); }}>
                  <Text style={styles.body}>{item}</Text>
                  {item === country && <Text style={styles.heroBadge}>Selected</Text>}
                </Pressable>
              ))}
              {matchingCountries.length === 0 && <Text style={styles.muted}>No countries found.</Text>}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions><Button onPress={() => setCountryPickerOpen(false)}>Cancel</Button></Dialog.Actions>
        </Dialog>
        <Dialog visible={hometownPickerOpen} onDismiss={() => setHometownPickerOpen(false)}>
          <Dialog.Title>Choose hometown</Dialog.Title>
          <Dialog.Content><ScrollView style={{ maxHeight: 320 }}>{hometowns.map(item => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === hometown }} accessibilityLabel={`${item}${item === hometown ? ', selected' : ''}`} style={styles.countryOption} onPress={() => { setHometown(item); setHometownPickerOpen(false); }}><Text style={styles.body}>{item}</Text>{item === hometown && <Text style={styles.heroBadge}>Selected</Text>}</Pressable>)}</ScrollView></Dialog.Content>
          <Dialog.Actions><Button onPress={() => setHometownPickerOpen(false)}>Cancel</Button></Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

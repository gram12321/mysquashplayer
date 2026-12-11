import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Chip, Text, TextInput } from 'react-native-paper';

import { COUNTRIES, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN, HERO_SKILL_TOTAL, getRemainingSkillPoints, type HeroInput } from '../game/core';
import { colors, styles } from './styles';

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
  const [skills, setSkills] = useState<HeroInput['skills']>({ technical: 50, physical: 50, mental: 50 });
  const remaining = getRemainingSkillPoints(skills);

  const changeSkill = (skill: Skill, amount: number) => {
    setSkills((current) => ({
      ...current,
      [skill]: Math.min(HERO_SKILL_MAX, Math.max(HERO_SKILL_MIN, current[skill] + amount)),
    }));
  };

  return (
    <View style={styles.list}>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>Your career starts here</Text>
        <Text style={styles.title}>Create your player</Text>
        <Text style={styles.muted}>Choose your identity and distribute your starting skills. You can enter the tour as soon as your career is created.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Player details</Text>
        <TextInput mode="outlined" label="Name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={60} disabled={busy} />
        <TextInput mode="outlined" label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" maxLength={2} disabled={busy} />
        <Text style={styles.muted}>Starting age: {HERO_AGE_MIN}–{HERO_AGE_MAX}.</Text>
        <Text style={styles.muted}>Choose a country</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator accessibilityLabel="Countries">
          <View style={styles.row}>
            {COUNTRIES.map((item) => (
              <Chip key={item} selected={country === item} onPress={() => setCountry(item)} disabled={busy} accessibilityLabel={`Country ${item}`}>
                {item}
              </Chip>
            ))}
          </View>
        </ScrollView>
      </View>
      <View style={styles.card}>
        <View style={styles.between}>
          <Text style={styles.sectionTitle}>Core skills</Text>
          <View style={styles.badge}><Text style={styles.badgeText}>{remaining} points left</Text></View>
        </View>
        <Text style={styles.muted}>Allocate {HERO_SKILL_TOTAL} points. Each skill can start between {HERO_SKILL_MIN} and {HERO_SKILL_MAX}.</Text>
        <Text style={styles.muted}>For now, matches use the average of these three skills. Starting distributions with the same total have the same match strength.</Text>
        {skillNames.map(({ key, label, description }) => (
          <View key={key} style={styles.between}>
            <View style={styles.grow}>
              <Text style={styles.value}>{label}</Text>
              <Text style={styles.muted}>{description}</Text>
            </View>
            <Button mode="outlined" compact onPress={() => changeSkill(key, -1)} disabled={busy || skills[key] <= HERO_SKILL_MIN} accessibilityLabel={`Decrease ${label}`}>−</Button>
            <Text style={[styles.value, { minWidth: 24, textAlign: 'center' }]}>{skills[key]}</Text>
            <Button mode="outlined" compact onPress={() => changeSkill(key, 1)} disabled={busy || skills[key] >= HERO_SKILL_MAX} accessibilityLabel={`Increase ${label}`}>+</Button>
          </View>
        ))}
      </View>
      <Button mode="contained" style={styles.button} contentStyle={styles.buttonContent} buttonColor={colors.accent} loading={busy} disabled={busy} onPress={() => onCreate({ name, country, age: Number(age), skills })}>Create career</Button>
      <Button disabled={busy} onPress={onCancel}>Back</Button>
    </View>
  );
}

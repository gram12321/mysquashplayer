import { createRandom, randomInteger } from '../random';
import {
  COUNTRIES, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN,
  HERO_SKILL_TOTAL, NPC_AGE_MAX, NPC_AGE_MIN, NPC_COUNT, NPC_FIRST_NAMES,
  NPC_LAST_NAMES, NPC_SKILL_MAX, NPC_SKILL_MIN, CONDITION, STARTING_BALANCE, NPC_BALANCE_MIN, NPC_BALANCE_MAX, PLAYER_HOMETOWNS,
} from './PlayerConstants';
import type { HeroInput, Player, Skills } from './PlayerTypes';
import type { Placement } from '../rankings/RankingTypes';

const clampCondition = (value: number) => Math.max(CONDITION.min, Math.min(CONDITION.max, value));
const initialCondition = () => ({ energy: CONDITION.initialEnergy, form: CONDITION.neutralForm, matchForm: CONDITION.initialMatchForm, morale: CONDITION.neutralMorale });

export function getConditionStrengthAdjustment(player: Player): number {
  const { energy, form, matchForm, morale } = player.condition;
  if ([energy, form, matchForm, morale].some(value => !Number.isFinite(value) || value < CONDITION.min || value > CONDITION.max)) throw new Error('Invalid player condition.');
  return (energy - CONDITION.initialEnergy) * CONDITION.energyStrengthWeight
    + (form - CONDITION.neutralForm) * CONDITION.formStrengthWeight
    + (matchForm - CONDITION.initialMatchForm) * CONDITION.matchFormStrengthWeight
    + (morale - CONDITION.neutralMorale) * CONDITION.moraleStrengthWeight;
}

export function recoverPlayerForDay(player: Player): Player {
  const { energy, form, matchForm, morale } = player.condition;
  const difference = CONDITION.neutralMorale - morale;
  return { ...player, condition: {
    energy: clampCondition(energy + CONDITION.dailyEnergyRecovery * Math.max(CONDITION.minimumRecoveryMultiplier,
      1 - Math.max(0, player.age - CONDITION.recoveryAgeBaseline) * CONDITION.recoveryAgePenalty)),
    form: form + Math.sign(CONDITION.neutralForm - form) * Math.min(Math.abs(CONDITION.neutralForm - form), CONDITION.dailyFormRecovery),
    matchForm: clampCondition(matchForm - CONDITION.dailyMatchFormDecay),
    morale: clampCondition(morale + Math.sign(difference) * Math.min(Math.abs(difference), CONDITION.dailyMoraleRecovery)),
  } };
}

export function fatiguePlayerForPoint(player: Player): Player {
  const cost = CONDITION.matchEnergyCostPerPoint
    * (1 + (CONDITION.fatiguePhysicalBaseline - player.skills.physical) / CONDITION.fatiguePhysicalDivisor)
    * (1 + (CONDITION.fatigueMatchFormBaseline - player.condition.matchForm) / CONDITION.fatigueMatchFormDivisor);
  return { ...player, condition: { ...player.condition, energy: clampCondition(player.condition.energy - cost) } };
}

export function applyMatchCondition(player: Player, won: boolean): Player {
  return { ...player, condition: {
    energy: player.condition.energy,
    form: clampCondition(player.condition.form + (won ? CONDITION.matchFormResultChange : -CONDITION.matchFormResultChange)),
    matchForm: clampCondition(player.condition.matchForm + CONDITION.matchFormGain),
    morale: clampCondition(player.condition.morale + (won ? CONDITION.matchMoraleChange : -CONDITION.matchMoraleChange)),
  } };
}

export function applyTournamentMorale(player: Player, seed: number, placement: Placement, drawSize = 16): Player {
  if (!Number.isInteger(seed) || seed < 1 || seed > drawSize) throw new Error('Invalid tournament seed.');
  const stages = Math.log2(drawSize);
  const expectedTier = Math.max(0, stages - Math.ceil(Math.log2(seed)));
  const actualTier: Record<Placement, number> = { champion: stages, finalist: stages - 1, semifinalist: stages - 2,
    quarterfinalist: stages - 3, roundOf16: stages - 4, roundOf32: stages - 5, firstRound: 0, qualifying: 0 };
  return { ...player, condition: { ...player.condition,
    morale: clampCondition(player.condition.morale + (actualTier[placement] - expectedTier) * CONDITION.tournamentMoralePerTier) } };
}

export function getRemainingSkillPoints(skills: Skills): number {
  return HERO_SKILL_TOTAL - skills.technical - skills.physical - skills.mental;
}

export function validateHeroInput(input: HeroInput): void {
  if (typeof input.name !== 'string' || input.name.trim().length === 0 || input.name.trim().length > 60) {
    throw new Error('Enter a name between 1 and 60 characters.');
  }
  if (!(COUNTRIES as readonly string[]).includes(input.country)) throw new Error('Choose a country.');
  const towns = PLAYER_HOMETOWNS[input.country as keyof typeof PLAYER_HOMETOWNS];
  if (!towns?.includes(input.hometown)) throw new Error('Choose a hometown in your country.');
  if (!Number.isInteger(input.age) || input.age < HERO_AGE_MIN || input.age > HERO_AGE_MAX) {
    throw new Error(`Age must be between ${HERO_AGE_MIN} and ${HERO_AGE_MAX}.`);
  }
  const skills = input.skills && [input.skills.technical, input.skills.physical, input.skills.mental];
  if (!skills || skills.some(value => !Number.isFinite(value) || Math.abs(Math.round(value * 100) - value * 100) > 1e-8 || value < HERO_SKILL_MIN || value > HERO_SKILL_MAX)
    || Math.abs(skills.reduce((sum, value) => sum + value, 0) - HERO_SKILL_TOTAL) > 1e-8) {
    throw new Error(`Skills must be ${HERO_SKILL_MIN}–${HERO_SKILL_MAX} and total ${HERO_SKILL_TOTAL}.`);
  }
}

export function createPlayers(input: HeroInput, seed: number): { players: Player[]; randomState: number } {
  validateHeroInput(input);
  const random = createRandom(seed);
  const players: Player[] = [{ id: 'hero', name: input.name.trim(), country: input.country,
    hometown: input.hometown, age: input.age,
    skills: { ...input.skills }, condition: initialCondition(), isHero: true, balance: STARTING_BALANCE,
    initialRankingPoints: randomInteger(random, 1, 100) }];
  for (let index = 0; index < NPC_COUNT; index++) {
    const pick = <T>(items: readonly T[]): T => items[randomInteger(random, 0, items.length - 1)];
    players.push({
      id: `npc-${index + 1}`, name: `${pick(NPC_FIRST_NAMES)} ${pick(NPC_LAST_NAMES)}`,
      country: pick(COUNTRIES), hometown: '', age: randomInteger(random, NPC_AGE_MIN, NPC_AGE_MAX),
      skills: {
        technical: randomInteger(random, NPC_SKILL_MIN * 100, NPC_SKILL_MAX * 100) / 100,
        physical: randomInteger(random, NPC_SKILL_MIN * 100, NPC_SKILL_MAX * 100) / 100,
        mental: randomInteger(random, NPC_SKILL_MIN * 100, NPC_SKILL_MAX * 100) / 100,
      }, condition: initialCondition(), isHero: false,
      balance: randomInteger(random, NPC_BALANCE_MIN, NPC_BALANCE_MAX), initialRankingPoints: randomInteger(random, 1, 100),
    });
    const npc = players[players.length - 1];
    const towns = PLAYER_HOMETOWNS[npc.country as keyof typeof PLAYER_HOMETOWNS];
    // Derive hometown without consuming random values and perturbing later game outcomes.
    npc.hometown = towns[(random.getState() + index) % towns.length];
  }
  return { players, randomState: random.getState() };
}

import { createRandom, randomInteger } from '../random';
import {
  COUNTRIES, HERO_AGE_MAX, HERO_AGE_MIN, HERO_SKILL_MAX, HERO_SKILL_MIN,
  HERO_SKILL_TOTAL, NPC_AGE_MAX, NPC_AGE_MIN, NPC_COUNT, NPC_FIRST_NAMES,
  NPC_LAST_NAMES, NPC_SKILL_MAX, NPC_SKILL_MIN,
} from './PlayerConstants';
import type { HeroInput, Player, Skills } from './PlayerTypes';

export function getRemainingSkillPoints(skills: Skills): number {
  return HERO_SKILL_TOTAL - skills.technical - skills.physical - skills.mental;
}

export function validateHeroInput(input: HeroInput): void {
  if (typeof input.name !== 'string' || input.name.trim().length === 0 || input.name.trim().length > 60) {
    throw new Error('Enter a name between 1 and 60 characters.');
  }
  if (!(COUNTRIES as readonly string[]).includes(input.country)) throw new Error('Choose a country.');
  if (!Number.isInteger(input.age) || input.age < HERO_AGE_MIN || input.age > HERO_AGE_MAX) {
    throw new Error(`Age must be between ${HERO_AGE_MIN} and ${HERO_AGE_MAX}.`);
  }
  const skills = input.skills && [input.skills.technical, input.skills.physical, input.skills.mental];
  if (!skills || skills.some(value => !Number.isInteger(value) || value < HERO_SKILL_MIN || value > HERO_SKILL_MAX)
    || skills.reduce((sum, value) => sum + value, 0) !== HERO_SKILL_TOTAL) {
    throw new Error(`Skills must be ${HERO_SKILL_MIN}–${HERO_SKILL_MAX} and total ${HERO_SKILL_TOTAL}.`);
  }
}

export function createPlayers(input: HeroInput, seed: number): { players: Player[]; randomState: number } {
  validateHeroInput(input);
  const random = createRandom(seed);
  const players: Player[] = [{ id: 'hero', name: input.name.trim(), country: input.country, age: input.age,
    skills: { ...input.skills }, isHero: true }];
  for (let index = 0; index < NPC_COUNT; index++) {
    const pick = <T>(items: readonly T[]): T => items[randomInteger(random, 0, items.length - 1)];
    players.push({
      id: `npc-${index + 1}`, name: `${pick(NPC_FIRST_NAMES)} ${pick(NPC_LAST_NAMES)}`,
      country: pick(COUNTRIES), age: randomInteger(random, NPC_AGE_MIN, NPC_AGE_MAX),
      skills: {
        technical: randomInteger(random, NPC_SKILL_MIN, NPC_SKILL_MAX),
        physical: randomInteger(random, NPC_SKILL_MIN, NPC_SKILL_MAX),
        mental: randomInteger(random, NPC_SKILL_MIN, NPC_SKILL_MAX),
      }, isHero: false,
    });
  }
  return { players, randomState: random.getState() };
}

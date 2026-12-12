export const HERO_SKILL_MIN = 30;
export const CONDITION = {
  min: 0, max: 100, initialEnergy: 100, initialMatchForm: 70, neutralMorale: 50,
  dailyEnergyRecovery: 8, recoveryAgeBaseline: 20, recoveryAgePenalty: 0.015, minimumRecoveryMultiplier: 0.5,
  dailyMatchFormDecay: 0.25, dailyMoraleRecovery: 0.5,
  matchEnergyCostPerPoint: 0.25, fatiguePhysicalBaseline: 50, fatiguePhysicalDivisor: 100,
  fatigueMatchFormBaseline: 70, fatigueMatchFormDivisor: 200, matchFormGain: 5,
  matchMoraleChange: 4, tournamentMoralePerTier: 3,
  energyStrengthWeight: 0.08, matchFormStrengthWeight: 0.04, moraleStrengthWeight: 0.04,
} as const;
export const HERO_SKILL_MAX = 70;
export const HERO_SKILL_TOTAL = 150;
export const HERO_AGE_MIN = 18;
export const HERO_AGE_MAX = 40;
export const NPC_COUNT = 32;
export const NPC_SKILL_MIN = 30;
export const NPC_SKILL_MAX = 70;
export const NPC_AGE_MIN = 18;
export const NPC_AGE_MAX = 40;
export const COUNTRIES = [
  'Australia', 'Canada', 'Denmark', 'Egypt', 'England', 'France', 'Germany',
  'India', 'Malaysia', 'New Zealand', 'Pakistan', 'Spain', 'United States',
] as const;
export const NPC_FIRST_NAMES = [
  'Alex', 'Amira', 'Avery', 'Cameron', 'Charlie', 'Dara', 'Eden', 'Elliot',
  'Farah', 'Harper', 'Hayden', 'Jules', 'Kai', 'Leila', 'Luca', 'Mika',
  'Morgan', 'Nadia', 'Noah', 'Noor', 'Oliver', 'Quinn', 'Riley', 'Robin',
  'Sam', 'Sasha', 'Taylor', 'Toni', 'Val', 'Yara', 'Zain', 'Zoe',
] as const;
export const NPC_LAST_NAMES = [
  'Ahmed', 'Ali', 'Andersen', 'Bennett', 'Chen', 'Das', 'Evans', 'Garcia',
  'Hassan', 'Ibrahim', 'Jones', 'Khan', 'Lee', 'Martin', 'Morgan', 'Murphy',
  'Ng', 'Olsen', 'Patel', 'Reed', 'Singh', 'Smith', 'Tan', 'Taylor',
] as const;

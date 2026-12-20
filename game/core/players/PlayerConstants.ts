export const HERO_SKILL_MIN = 0.3;
export const CONDITION = {
  min: 0, max: 1, initialEnergy: 1, neutralForm: 0.5, initialMatchForm: 0.7, neutralMorale: 0.5,
  dailyEnergyRecovery: 0.08, recoveryAgeBaseline: 20, recoveryAgePenalty: 0.015, minimumRecoveryMultiplier: 0.5,
  dailyFormRecovery: 0.001, dailyMatchFormDecay: 0.0025, dailyMoraleRecovery: 0.005,
  matchFormResultChange: 0.02,
  matchEnergyCostPerPoint: 0.0025, fatiguePhysicalBaseline: 0.5, fatiguePhysicalDivisor: 1,
  fatigueMatchFormBaseline: 0.7, fatigueMatchFormDivisor: 2, matchFormGain: 0.05,
  matchMoraleChange: 0.04, tournamentMoralePerTier: 0.03,
  energyStrengthWeight: 0.08, formStrengthWeight: 0.04, matchFormStrengthWeight: 0.04, moraleStrengthWeight: 0.04,
} as const;
export const HERO_SKILL_MAX = 0.7;
export const HERO_SKILL_TOTAL = 1.5;
export const HERO_AGE_MIN = 18;
export const HERO_AGE_MAX = 40;
export const NPC_COUNT = 256;
export const STARTING_BALANCE = 5000;
export const NPC_BALANCE_MIN = 1000;
export const NPC_BALANCE_MAX = 10000;
export const NPC_SKILL_MIN = 0.3;
export const NPC_SKILL_MAX = 0.7;
export const NPC_AGE_MIN = 18;
export const NPC_AGE_MAX = 40;
export const COUNTRIES = [
  'Australia', 'Canada', 'Denmark', 'Egypt', 'England', 'France', 'Germany',
  'India', 'Malaysia', 'New Zealand', 'Pakistan', 'Spain', 'United States',
] as const;
/** Player towns; tournament venues stay a separate event catalogue. */
export const PLAYER_HOMETOWNS: Record<(typeof COUNTRIES)[number], readonly string[]> = {
  Australia: ['Melbourne', 'Sydney', 'Perth', 'Brisbane'],
  Canada: ['Toronto', 'Vancouver', 'Montreal', 'Calgary'],
  Denmark: ['Copenhagen', 'Aarhus', 'Odense', 'Aalborg'],
  Egypt: ['Cairo', 'Alexandria', 'Giza'],
  England: ['London', 'Birmingham', 'Manchester', 'Leeds'],
  France: ['Paris', 'Lyon', 'Marseille', 'Bordeaux'],
  Germany: ['Berlin', 'Hamburg', 'Munich', 'Frankfurt'],
  India: ['Mumbai', 'Delhi', 'Chennai', 'Bengaluru'],
  Malaysia: ['Kuala Lumpur', 'George Town', 'Johor Bahru', 'Ipoh'],
  'New Zealand': ['Auckland', 'Wellington', 'Christchurch', 'Dunedin'],
  Pakistan: ['Lahore', 'Karachi', 'Islamabad', 'Peshawar'],
  Spain: ['Barcelona', 'Madrid', 'Valencia', 'Seville'],
  'United States': ['New York', 'Chicago', 'Cleveland', 'Los Angeles', 'Boston', 'Houston'],
};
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

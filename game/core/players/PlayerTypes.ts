export interface Skills {
  technical: number;
  physical: number;
  mental: number;
}

export interface HeroInput {
  name: string;
  country: string;
  hometown: string;
  age: number;
  skills: Skills;
}

export interface Player extends HeroInput {
  hometown: string;
  id: string;
  isHero: boolean;
  condition: PlayerCondition;
  balance: number;
  initialRankingPoints: number;
}

export interface PlayerCondition {
  energy: number;
  form: number;
  matchForm: number;
  morale: number;
}

export interface Skills {
  technical: number;
  physical: number;
  mental: number;
}

export interface HeroInput {
  name: string;
  country: string;
  age: number;
  skills: Skills;
}

export interface Player extends HeroInput {
  id: string;
  isHero: boolean;
}

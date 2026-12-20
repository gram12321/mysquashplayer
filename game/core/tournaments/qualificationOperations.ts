import type { RandomStream } from '../random';

/** One independent qualification path into a single main-draw place. */
export interface QualificationPath {
  entrants: string[];
  bracketSize: number;
}

export interface QualificationPlan {
  directEntrants: string[];
  paths: QualificationPath[];
}

/**
 * Split a ranked applicant list into direct entrants and qualification paths.
 * Each path produces exactly one qualifier. Paths are seeded in serpentine
 * order so the highest ranked qualifying players head different paths.
 */
export function mainDrawCapacity(drawSize: number): number {
  return drawSize === 32 ? 24 : drawSize === 64 ? 48 : drawSize;
}

export function planQualification(rankedApplicants: readonly string[], mainSize: number, maxQualifierPlaces = mainSize / 2): QualificationPlan {
  if (![8, 16, 24, 32, 48, 64].includes(mainSize) || new Set(rankedApplicants).size !== rankedApplicants.length) {
    throw new Error('Invalid tournament field.');
  }
  if (rankedApplicants.length <= mainSize) return { directEntrants: [...rankedApplicants], paths: [] };
  const qualifierPlaces = Math.min(maxQualifierPlaces, rankedApplicants.length - mainSize);
  const directCount = mainSize - qualifierPlaces;
  const qualifying = rankedApplicants.slice(directCount);
  const paths: QualificationPath[] = Array.from({ length: qualifierPlaces }, () => ({ entrants: [], bracketSize: 0 }));
  qualifying.forEach((id, index) => {
    const row = Math.floor(index / qualifierPlaces);
    const column = index % qualifierPlaces;
    paths[row % 2 === 0 ? column : qualifierPlaces - column - 1].entrants.push(id);
  });
  for (const path of paths) path.bracketSize = 2 ** Math.ceil(Math.log2(path.entrants.length));
  return { directEntrants: rankedApplicants.slice(0, directCount), paths };
}

/** Standard seeded order; missing seeds are byes, never simulated matches. */
export function knockoutSeedOrder(size: number): number[] {
  if (!Number.isInteger(size) || size < 2 || (size & (size - 1)) !== 0) throw new Error('Invalid bracket size.');
  let seeds = [1, 2];
  while (seeds.length < size) {
    const nextSize = seeds.length * 2;
    seeds = seeds.flatMap((seed, index) => index % 2 === 0 ? [seed, nextSize + 1 - seed] : [nextSize + 1 - seed, seed]);
  }
  return seeds;
}
/** Draw ranked qualification entrants into fixed knockout paths. */
export function createQualificationDraw(plan: QualificationPlan, ranking: readonly string[], random: RandomStream): (string | null)[][] {
  if (!plan.paths.length) return [];
  const count = plan.paths.length;
  const size = 2 ** Math.ceil(Math.log2(count));
  const pathOrder = count === 1 ? [1] : knockoutSeedOrder(size).filter(seed => seed <= count);
  const paths = pathOrder.map(seed => [...plan.paths[seed - 1].entrants]);
  const ranked = ranking.filter(id => paths.some(path => path.includes(id)));
  for (let row = 0; row < Math.max(...paths.map(path => path.length)); row++) {
    for (let boundary = 2; boundary < ranked.length; boundary *= 2) {
      const positions = paths.map((path, index) => ({ index, seed: ranked.indexOf(path[row]) + 1 }))
        .filter(({ seed }) => seed > boundary && seed <= boundary * 2).map(({ index }) => index);
      for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(random.next() * (i + 1));
        [paths[positions[i]][row], paths[positions[j]][row]] = [paths[positions[j]][row], paths[positions[i]][row]];
      }
    }
  }
  return paths.map(path => {
    path.sort((a, b) => ranking.indexOf(a) - ranking.indexOf(b));
    if (path.length === 1) return path;
    const order = knockoutSeedOrder(2 ** Math.ceil(Math.log2(path.length)));
    for (let boundary = 2; boundary < path.length; boundary *= 2) {
      const positions = order.map((seed, index) => ({ seed, index }))
        .filter(({ seed }) => seed > boundary && seed <= boundary * 2 && seed <= path.length).map(({ index }) => index);
      for (let i = positions.length - 1; i > 0; i--) {
        const j = Math.floor(random.next() * (i + 1));
        [order[positions[i]], order[positions[j]]] = [order[positions[j]], order[positions[i]]];
      }
    }
    return order.map(seed => path[seed - 1] ?? null);
  });
}

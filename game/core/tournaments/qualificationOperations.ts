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
export function planQualification(rankedApplicants: readonly string[], mainSize: number): QualificationPlan {
  if (![8, 16, 32, 64].includes(mainSize) || new Set(rankedApplicants).size !== rankedApplicants.length) {
    throw new Error('Invalid tournament field.');
  }
  if (rankedApplicants.length <= mainSize) return { directEntrants: [...rankedApplicants], paths: [] };
  const qualifierPlaces = Math.min(mainSize / 2, rankedApplicants.length - mainSize);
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
    seeds = seeds.flatMap(seed => [seed, nextSize + 1 - seed]);
  }
  return seeds;
}

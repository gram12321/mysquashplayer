import { useStore } from 'zustand';

import { careerStorage } from '../persistence/careerStorage';
import { makeCareerStore, type CareerStore } from './careerState';

export const careerStore = makeCareerStore(careerStorage);

/** React hook backed by the single active local career. */
export function useCareerStore<T>(selector: (state: CareerStore) => T): T {
  return useStore(careerStore, selector);
}

import { createStore, type StoreApi } from 'zustand/vanilla';

import {
  advanceDay,
  createCareer,
  markAllNotificationsRead,
  playFriendlyMatch,
  markNotificationRead,
  setTournamentEntry,
  type Career,
  type HeroInput,
} from '../core';
import type { CareerStorage } from '../persistence/careerStorage';

export interface CareerStore {
  career: Career | null;
  status: 'loading' | 'ready' | 'error';
  busy: boolean;
  error: string | null;
  initialize(): Promise<void>;
  newCareer(input: HeroInput): Promise<void>;
  setTournamentEntry(tournamentId: string, enterHero: boolean): Promise<void>;
  playFriendlyMatch(opponentId: string): Promise<void>;
  advanceDay(): Promise<void>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  resetCareer(): Promise<void>;
  clearError(): void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

/** All state transitions are single-flight. The displayed world changes only after storage succeeds. */
export function makeCareerStore(
  storage: CareerStorage,
  makeSeed: () => number = () => Math.floor(Math.random() * 0x100000000),
): StoreApi<CareerStore> {
  return createStore<CareerStore>((set, get) => {
    async function runChange(operation: (career: Career) => Career): Promise<void> {
      if (get().busy || get().status !== 'ready') return;
      set({ busy: true, error: null });
      try {
        const current = get().career;
        if (!current) throw new Error('Start a career first.');
        const next = operation(current);
        await storage.save(next);
        set({ career: next });
      } catch (error) {
        set({ error: errorMessage(error) });
      } finally {
        set({ busy: false });
      }
    }

    return {
      career: null,
      status: 'loading',
      busy: false,
      error: null,
      async initialize() {
        if (get().busy || get().status === 'ready') return;
        set({ busy: true, status: 'loading', error: null });
        try {
          const career = await storage.load();
          set({ career, status: 'ready' });
        } catch (error) {
          set({ career: null, status: 'error', error: errorMessage(error) });
        } finally {
          set({ busy: false });
        }
      },
      async newCareer(input) {
        if (get().busy || get().status !== 'ready') return;
        set({ busy: true, error: null });
        try {
          const career = createCareer(input, makeSeed());
          await storage.save(career);
          set({ career });
        } catch (error) {
          set({ error: errorMessage(error) });
        } finally {
          set({ busy: false });
        }
      },
      setTournamentEntry: (tournamentId, enterHero) => runChange((career) => setTournamentEntry(career, tournamentId, enterHero)),
      playFriendlyMatch: (opponentId) => runChange((career) => playFriendlyMatch(career, opponentId)),
      advanceDay: () => runChange(advanceDay),
      markNotificationRead: (id) => runChange((career) => markNotificationRead(career, id)),
      markAllNotificationsRead: () => runChange(markAllNotificationsRead),
      async resetCareer() {
        if (get().busy) return;
        set({ busy: true, error: null });
        try {
          await storage.reset();
          set({ career: null, status: 'ready' });
        } catch (error) {
          set({ error: errorMessage(error) });
        } finally {
          set({ busy: false });
        }
      },
      clearError: () => set({ error: null }),
    };
  });
}

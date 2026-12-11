import * as SQLite from 'expo-sqlite';

import { validateCareer, type Career } from '../core';

/** Storage errors are deliberately propagated to the caller; an invalid save is never replaced implicitly. */
export interface CareerStorage {
  load(): Promise<Career | null>;
  save(career: Career): Promise<void>;
  reset(): Promise<void>;
}

const databaseName = 'mysquashplayer.db';
let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

function database(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(databaseName)
      .then(async (db) => {
        await db.execAsync(
          'CREATE TABLE IF NOT EXISTS career_save (id INTEGER PRIMARY KEY CHECK (id = 1), payload TEXT NOT NULL)',
        );
        return db;
      })
      .catch((error: unknown) => {
        // Opening can fail transiently; allow the user to retry without restarting the app.
        databasePromise = undefined;
        throw error;
      });
  }
  return databasePromise;
}

export const careerStorage: CareerStorage = {
  async load() {
    const db = await database();
    const row = await db.getFirstAsync<{ payload: unknown }>('SELECT payload FROM career_save WHERE id = 1');
    if (row === null) return null;
    try {
      if (typeof row.payload !== 'string') throw new Error('Save payload is not text');
      return validateCareer(JSON.parse(row.payload) as unknown);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown validation error';
      throw new Error(`The saved career is invalid or incompatible: ${detail}`);
    }
  },

  async save(career) {
    // Validate before writing so an invalid runtime state cannot replace a good save.
    const payload = JSON.stringify(validateCareer(career));
    const db = await database();
    // The entire career, including random state and awards, is written by one atomic SQLite statement.
    await db.runAsync(
      'INSERT INTO career_save (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload',
      payload,
    );
  },

  async reset() {
    const db = await database();
    await db.runAsync('DELETE FROM career_save WHERE id = 1');
  },
};

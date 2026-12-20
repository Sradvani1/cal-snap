/**
 * Optional integration test — run with Firestore + Auth emulators:
 *
 *   pnpm test:integration
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MealEntry } from '@/lib/models/meal-entry';
import {
  deleteFavorite,
  fetchFavorites,
  saveFavorite,
} from '@/lib/repositories/favorites';

let testEnv: RulesTestEnvironment;

function dbFor(uid: string): Firestore {
  return testEnv.authenticatedContext(uid).firestore() as unknown as Firestore;
}

function makeEntry(uid: string, overrides: Partial<MealEntry> = {}): MealEntry {
  return {
    id: overrides.id ?? 'fav-meal-1',
    userId: uid,
    timestamp: overrides.timestamp ?? new Date('2026-06-27T12:00:00'),
    mealType: overrides.mealType ?? 'lunch',
    totalCalories: overrides.totalCalories ?? 500,
    totalProteinG: overrides.totalProteinG ?? 30,
    totalCarbsG: overrides.totalCarbsG ?? 40,
    totalFatG: overrides.totalFatG ?? 15,
    totalSaturatedFatG: overrides.totalSaturatedFatG ?? 1,
    totalUnsaturatedFatG: overrides.totalUnsaturatedFatG ?? 4,
    totalFiberG: overrides.totalFiberG ?? 5,
    geminiConfidence: overrides.geminiConfidence ?? 0.9,
    isManuallyAdjusted: overrides.isManuallyAdjusted ?? false,
    items: overrides.items ?? [],
    ...overrides,
  };
}

describe('favorite save dedupe (Firestore)', () => {
  beforeAll(async () => {
    const rulesPath = path.join(process.cwd(), 'firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-calsnap',
      firestore: { rules },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('returns the existing favorite when the same meal is saved twice', async () => {
    const uid = 'fav-dedupe-same-meal';
    const db = dbFor(uid);
    const entry = makeEntry(uid);

    const firstId = await saveFavorite(uid, entry, db);
    const secondId = await saveFavorite(uid, entry, db);

    expect(secondId).toBe(firstId);
    expect(await fetchFavorites(uid, db)).toHaveLength(1);
  });

  it('returns the source favorite when the meal was logged from it', async () => {
    const uid = 'fav-dedupe-source';
    const db = dbFor(uid);
    const sourceId = await saveFavorite(uid, makeEntry(uid, { id: 'meal-orig' }), db);

    const loggedFromSource = makeEntry(uid, {
      id: 'meal-copy',
      sourceFavoriteId: sourceId,
    });
    const resultId = await saveFavorite(uid, loggedFromSource, db);

    expect(resultId).toBe(sourceId);
    expect(await fetchFavorites(uid, db)).toHaveLength(1);
  });

  it('creates a new favorite after the existing one is deleted', async () => {
    const uid = 'fav-dedupe-after-delete';
    const db = dbFor(uid);
    const entry = makeEntry(uid);

    const firstId = await saveFavorite(uid, entry, db);
    await deleteFavorite(uid, firstId, db);
    const secondId = await saveFavorite(uid, entry, db);

    expect(secondId).not.toBe(firstId);
    expect(await fetchFavorites(uid, db)).toHaveLength(1);
  });

  it('creates separate favorites for different meals with identical items', async () => {
    const uid = 'fav-dedupe-different-meals';
    const db = dbFor(uid);

    const firstId = await saveFavorite(uid, makeEntry(uid, { id: 'meal-a' }), db);
    const secondId = await saveFavorite(uid, makeEntry(uid, { id: 'meal-b' }), db);

    expect(secondId).not.toBe(firstId);
    expect(await fetchFavorites(uid, db)).toHaveLength(2);
  });
});

import { describe, expect, it } from 'vitest';
import {
  findFavoriteLink,
  findLinkedFavorite,
} from '@/lib/favorites/find-linked-favorite';
import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';

function favorite(id: string, originalMealId: string): FavoriteMeal {
  return {
    id,
    userId: 'user-1',
    originalMealId,
    name: 'Chicken Rice',
    mealType: 'lunch',
    totalCalories: 300,
    totalProteinG: 10,
    totalCarbsG: 40,
    totalFatG: 8,
    totalFiberG: 5,
    items: [],
    useCount: 0,
    lastUsedAt: null,
    createdAt: new Date('2026-07-01T10:00:00'),
    updatedAt: new Date('2026-07-01T10:00:00'),
  };
}

function meal(overrides: Partial<MealEntry> = {}): MealEntry {
  return {
    id: 'meal-1',
    userId: 'user-1',
    timestamp: new Date('2026-07-02T12:00:00'),
    mealType: 'lunch',
    totalCalories: 300,
    totalProteinG: 10,
    totalCarbsG: 40,
    totalFatG: 8,
    totalSaturatedFatG: 1,
    totalUnsaturatedFatG: 3,
    totalFiberG: 5,
    geminiConfidence: 0,
    isManuallyAdjusted: true,
    items: [],
    ...overrides,
  };
}

describe('findLinkedFavorite', () => {
  const favorites = [favorite('fav-1', 'meal-1'), favorite('fav-2', 'meal-9')];

  it('matches the favorite created from this meal', () => {
    expect(findLinkedFavorite(favorites, meal())?.id).toBe('fav-1');
  });

  it('matches the source favorite this meal was logged from', () => {
    const loggedFromFavorite = meal({ id: 'meal-2', sourceFavoriteId: 'fav-1' });
    expect(findLinkedFavorite(favorites, loggedFromFavorite)?.id).toBe('fav-1');
  });

  it('returns undefined when neither link matches', () => {
    expect(findLinkedFavorite(favorites, meal({ id: 'meal-3' }))).toBeUndefined();
    expect(
      findLinkedFavorite(favorites, meal({ id: 'meal-3', sourceFavoriteId: 'fav-99' })),
    ).toBeUndefined();
  });

  it('returns undefined for an undefined favorites list', () => {
    expect(findLinkedFavorite(undefined, meal())).toBeUndefined();
  });
});

describe('findFavoriteLink', () => {
  const favorites = [favorite('fav-1', 'meal-1'), favorite('fav-2', 'meal-9')];

  it('reports an origin link when the favorite was created from the meal', () => {
    expect(findFavoriteLink(favorites, meal())).toMatchObject({
      kind: 'origin',
      favorite: { id: 'fav-1' },
    });
  });

  it('reports a source link when the meal was logged from the favorite', () => {
    expect(
      findFavoriteLink(favorites, meal({ id: 'meal-2', sourceFavoriteId: 'fav-1' })),
    ).toMatchObject({ kind: 'source', favorite: { id: 'fav-1' } });
  });

  it('prefers the origin link when both links match', () => {
    const both = [favorite('fav-1', 'meal-1')];
    expect(
      findFavoriteLink(both, meal({ sourceFavoriteId: 'fav-1' }))?.kind,
    ).toBe('origin');
  });
});

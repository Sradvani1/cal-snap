import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';

export type FavoriteLinkKind = 'origin' | 'source';

export interface FavoriteLink {
  favorite: FavoriteMeal;
  /** `origin`: the favorite was created from this meal. `source`: the meal was logged from this favorite. */
  kind: FavoriteLinkKind;
}

/**
 * The favorite linked to a meal, if any: either the favorite created from
 * this meal (`originalMealId`) or the source favorite this meal was logged
 * from (`sourceFavoriteId`).
 */
export function findFavoriteLink(
  favorites: FavoriteMeal[] | undefined,
  meal: MealEntry,
): FavoriteLink | undefined {
  const origin = favorites?.find((f) => f.originalMealId === meal.id);
  if (origin) {
    return { favorite: origin, kind: 'origin' };
  }
  const source = meal.sourceFavoriteId
    ? favorites?.find((f) => f.id === meal.sourceFavoriteId)
    : undefined;
  return source ? { favorite: source, kind: 'source' } : undefined;
}

export function findLinkedFavorite(
  favorites: FavoriteMeal[] | undefined,
  meal: MealEntry,
): FavoriteMeal | undefined {
  return findFavoriteLink(favorites, meal)?.favorite;
}

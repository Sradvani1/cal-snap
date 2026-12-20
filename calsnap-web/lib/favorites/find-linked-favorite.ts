import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';

/**
 * The favorite linked to a meal, if any: either the favorite created from
 * this meal (`originalMealId`) or the source favorite this meal was logged
 * from (`sourceFavoriteId`).
 */
export function findLinkedFavorite(
  favorites: FavoriteMeal[] | undefined,
  meal: MealEntry,
): FavoriteMeal | undefined {
  return favorites?.find(
    (f) => f.originalMealId === meal.id || f.id === meal.sourceFavoriteId,
  );
}

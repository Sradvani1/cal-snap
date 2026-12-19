import type { MealEntry } from '@/lib/models/meal-entry';

/**
 * Case-insensitive substring match on the meal's food item names.
 * An empty query returns the full list unchanged (order preserved).
 */
export function filterMeals(meals: MealEntry[], query: string): MealEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return meals;
  return meals.filter((meal) =>
    meal.items.some((item) => item.name.toLowerCase().includes(q)),
  );
}

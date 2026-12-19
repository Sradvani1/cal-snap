import { describe, expect, it } from 'vitest';
import { filterMeals } from '@/lib/meal-log/filter-meals';
import type { MealEntry } from '@/lib/models/meal-entry';

function meal(id: string, itemNames: string[]): MealEntry {
  return {
    id,
    userId: 'user-1',
    timestamp: new Date('2026-07-01T12:00:00'),
    mealType: 'breakfast',
    totalCalories: 300,
    totalProteinG: 10,
    totalCarbsG: 40,
    totalFatG: 8,
    totalSaturatedFatG: 1,
    totalUnsaturatedFatG: 3,
    totalFiberG: 5,
    geminiConfidence: 0,
    isManuallyAdjusted: true,
    items: itemNames.map((itemName, i) => ({
      id: `item-${id}-${i}`,
      name: itemName,
      estimatedWeightG: 100,
      calories: 100,
      proteinG: 5,
      carbsG: 10,
      fatG: 2,
      saturatedFatG: 0.5,
      unsaturatedFatG: 1.5,
      fiberG: 1,
      confidence: 0.9,
      isFlagged: false,
    })),
  };
}

describe('filterMeals', () => {
  const meals = [
    meal('oats', ['Rolled Oats', 'Milk']),
    meal('chicken', ['Chicken Breast', 'Rice']),
    meal('yogurt', ['Greek Yogurt', 'Honey']),
  ];

  it('returns the full list for an empty query', () => {
    expect(filterMeals(meals, '')).toEqual(meals);
    expect(filterMeals(meals, '   ')).toEqual(meals);
  });

  it('matches food item names case-insensitively', () => {
    expect(filterMeals(meals, 'oat').map((m) => m.id)).toEqual(['oats']);
    expect(filterMeals(meals, 'CHICKEN').map((m) => m.id)).toEqual(['chicken']);
  });

  it('matches any item inside the meal and preserves order', () => {
    expect(filterMeals(meals, 'honey').map((m) => m.id)).toEqual(['yogurt']);
    expect(filterMeals(meals, 'rice').map((m) => m.id)).toEqual(['chicken']);
  });

  it('excludes meals when no item matches', () => {
    expect(filterMeals(meals, 'pizza')).toEqual([]);
    expect(filterMeals(meals, 'breakfast')).toEqual([]);
  });
});

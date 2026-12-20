import type { MealType } from '@/lib/models/meal-type';
import type { FoodItem } from '@/lib/models/food-item';

/** Logged meal entry. Totals and item weights are in metric units. */
export interface MealEntry {
  id: string;
  userId: string;
  timestamp: Date;
  mealType: MealType;
  /** Firebase Storage path; populated when a photo is uploaded (W04). */
  photoStoragePath?: string;
  textDescription?: string;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalSaturatedFatG: number;
  totalUnsaturatedFatG: number;
  totalFiberG: number;
  geminiConfidence: number;
  isManuallyAdjusted: boolean;
  estimationNotes?: string;
  /** Favorite this meal was logged from, when applicable. Links the logged
   * copy back to its source favorite so star state survives re-logging. */
  sourceFavoriteId?: string;
  items: FoodItem[];
}

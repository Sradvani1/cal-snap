import { describe, expect, it } from 'vitest';
import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';
import type { UserProfile } from '@/lib/models/user-profile';
import type { WeighIn } from '@/lib/models/weigh-in';
import { makeCSV } from '@/lib/services/data-export';

const timestamp = new Date(1_700_000_000_000);

function makeMeal(overrides: Partial<MealEntry> = {}): MealEntry {
  return {
    id: 'meal-abc',
    userId: 'user-xyz',
    timestamp,
    mealType: 'lunch',
    textDescription: 'Chicken, rice',
    totalCalories: 500,
    totalProteinG: 40,
    totalCarbsG: 50,
    totalFatG: 12,
    totalSaturatedFatG: 3,
    totalUnsaturatedFatG: 9,
    totalFiberG: 5,
    geminiConfidence: 0.9,
    isManuallyAdjusted: false,
    items: [],
    ...overrides,
  };
}

function makeWeighIn(overrides: Partial<WeighIn> = {}): WeighIn {
  return {
    id: 'weighin-def',
    userId: 'user-xyz',
    date: timestamp,
    weightKg: 78.5,
    calculatedTDEE: 2400,
    adjustedDailyTarget: 2050,
    bmi: 24.5,
    source: 'manual',
    ...overrides,
  };
}

function makeFavorite(overrides: Partial<FavoriteMeal> = {}): FavoriteMeal {
  return {
    id: 'fav-1',
    userId: 'user-xyz',
    originalMealId: 'meal-abc',
    name: 'Chicken rice',
    mealType: 'lunch',
    totalCalories: 500,
    totalProteinG: 40,
    totalCarbsG: 50,
    totalFatG: 12,
    totalFiberG: 5,
    items: [],
    useCount: 2,
    lastUsedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-xyz',
    name: 'Alex',
    sex: 'female',
    dateOfBirth: new Date(1990, 0, 1),
    heightCm: 165,
    startingWeightKg: 70,
    goalWeightKg: 60,
    goalTargetDate: new Date(2027, 0, 1),
    activityLevel: 'moderatelyActive',
    dailyCalorieTarget: 1800,
    tdee: 2150,
    deficitKcal: 350,
    macroTargetProteinPct: 0.28,
    macroTargetCarbsPct: 0.47,
    macroTargetFatPct: 0.25,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

describe('data-export', () => {
  it('produces CSV with all sections and rows', () => {
    const csv = makeCSV({
      meals: [makeMeal()],
      weighIns: [makeWeighIn()],
      favorites: [makeFavorite()],
      profile: makeProfile(),
      extras: {
        onboardingCompleted: true,
        currentWeightKg: 78.5,
        useLbsForWeight: true,
        useImperialForHeight: false,
        weighInReminderEnabled: true,
      },
    });

    expect(csv).toContain('# meals');
    expect(csv).toContain('# weigh_ins');
    expect(csv).toContain('# favorites');
    expect(csv).toContain('# profile');
    expect(csv).toContain('id,userId,timestamp,mealType,calories');
    expect(csv).toContain('id,userId,date,weightKg,tdee,target,bmi,source');
    expect(csv).toContain('meal-abc');
    expect(csv).toContain('weighin-def');
    expect(csv).toContain('fav-1');
    expect(csv).toContain('currentWeightKg,78.5');
    expect(csv).toContain('500');
    expect(csv).toContain('78.5');
    expect(csv).not.toContain('photoStoragePath');
    expect(csv).not.toContain('photoData');
  });

  it('leaves a missing weigh-in BMI empty instead of writing zero', () => {
    const csv = makeCSV({
      meals: [],
      weighIns: [makeWeighIn({ bmi: undefined })],
      favorites: [],
      profile: makeProfile(),
    });

    expect(csv).toContain('weighin-def,user-xyz,2023-11-14T22:13:20.000Z,78.5,2400,2050,,manual');
  });

  it('neutralizes spreadsheet formula injection in free text', () => {
    const csv = makeCSV({
      meals: [makeMeal({ textDescription: '=HYPERLINK("https://evil.example")' })],
      weighIns: [],
      favorites: [makeFavorite({ name: '@SUM(1+1)' })],
      profile: makeProfile({ name: '+Alex' }),
    });

    expect(csv).not.toMatch(/(^|,)=HYPERLINK/);
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.example"")"`);
    expect(csv).toContain(`'@SUM(1+1)`);
    expect(csv).toContain(`'+Alex`);
  });
});

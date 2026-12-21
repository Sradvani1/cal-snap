import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';
import type { ProfileExtras } from '@/lib/models/profile-doc';
import type { UserProfile } from '@/lib/models/user-profile';
import type { WeighIn } from '@/lib/models/weigh-in';

const MEALS_HEADER =
  'id,userId,timestamp,mealType,calories,proteinG,carbsG,fatG,fiberG,confidence,isManuallyAdjusted,description';
const WEIGH_INS_HEADER =
  'id,userId,date,weightKg,tdee,target,bmi,source';
const FAVORITES_HEADER =
  'id,userId,originalMealId,name,mealType,calories,proteinG,carbsG,fatG,fiberG,useCount,lastUsedAt,createdAt';
const PROFILE_HEADER = 'field,value';

export interface ExportData {
  meals: MealEntry[];
  weighIns: WeighIn[];
  favorites: FavoriteMeal[];
  profile: UserProfile;
  extras?: ProfileExtras;
}

/**
 * Escapes a CSV cell and neutralizes spreadsheet formula injection: a cell
 * starting with =, +, -, @, tab or CR is prefixed with an apostrophe.
 */
function escapeCSV(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (!/[",\n\r]/.test(guarded)) {
    return guarded;
  }
  return `"${guarded.replace(/"/g, '""')}"`;
}

function csvRow(values: Array<string | number | null | undefined>): string {
  return values
    .map((value) => escapeCSV(value === null || value === undefined ? '' : String(value)))
    .join(',');
}

function iso8601(date: Date): string {
  return date.toISOString();
}

function formatDouble(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function profileRows(profile: UserProfile, extras?: ProfileExtras): Array<[string, string]> {
  return [
    ['id', profile.id],
    ['name', profile.name],
    ['sex', profile.sex],
    ['dateOfBirth', iso8601(profile.dateOfBirth)],
    ['heightCm', formatDouble(profile.heightCm)],
    ['startingWeightKg', formatDouble(profile.startingWeightKg)],
    ['currentWeightKg', extras ? formatDouble(extras.currentWeightKg) : ''],
    ['goalWeightKg', formatDouble(profile.goalWeightKg)],
    ['goalTargetDate', profile.goalTargetDate ? iso8601(profile.goalTargetDate) : ''],
    ['activityLevel', profile.activityLevel],
    ['dailyCalorieTarget', String(profile.dailyCalorieTarget)],
    ['tdee', String(profile.tdee)],
    ['deficitKcal', String(profile.deficitKcal)],
    ['macroTargetProteinPct', formatDouble(profile.macroTargetProteinPct)],
    ['macroTargetCarbsPct', formatDouble(profile.macroTargetCarbsPct)],
    ['macroTargetFatPct', formatDouble(profile.macroTargetFatPct)],
    ['useLbsForWeight', extras ? String(extras.useLbsForWeight) : ''],
    ['useImperialForHeight', extras ? String(extras.useImperialForHeight) : ''],
    [
      'weighInReminderEnabled',
      extras?.weighInReminderEnabled === undefined
        ? ''
        : String(extras.weighInReminderEnabled),
    ],
    ['onboardingCompleted', extras ? String(extras.onboardingCompleted) : ''],
    ['createdAt', iso8601(profile.createdAt)],
    ['updatedAt', iso8601(profile.updatedAt)],
  ];
}

export function makeCSV({
  meals,
  weighIns,
  favorites,
  profile,
  extras,
}: ExportData): string {
  const lines: string[] = ['# meals', MEALS_HEADER];

  const sortedMeals = [...meals].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime(),
  );
  for (const meal of sortedMeals) {
    lines.push(
      csvRow([
        meal.id,
        meal.userId,
        iso8601(meal.timestamp),
        meal.mealType,
        meal.totalCalories,
        formatDouble(meal.totalProteinG),
        formatDouble(meal.totalCarbsG),
        formatDouble(meal.totalFatG),
        formatDouble(meal.totalFiberG),
        formatDouble(meal.geminiConfidence),
        meal.isManuallyAdjusted ? 'true' : 'false',
        meal.textDescription ?? '',
      ]),
    );
  }

  lines.push('# weigh_ins', WEIGH_INS_HEADER);

  const sortedWeighIns = [...weighIns].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  );
  for (const weighIn of sortedWeighIns) {
    lines.push(
      csvRow([
        weighIn.id,
        weighIn.userId,
        iso8601(weighIn.date),
        formatDouble(weighIn.weightKg),
        weighIn.calculatedTDEE ?? '',
        weighIn.adjustedDailyTarget ?? '',
        weighIn.bmi === undefined ? '' : formatDouble(weighIn.bmi),
        weighIn.source ?? '',
      ]),
    );
  }

  lines.push('# favorites', FAVORITES_HEADER);

  const sortedFavorites = [...favorites].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
  for (const favorite of sortedFavorites) {
    lines.push(
      csvRow([
        favorite.id,
        favorite.userId,
        favorite.originalMealId,
        favorite.name,
        favorite.mealType,
        favorite.totalCalories,
        formatDouble(favorite.totalProteinG),
        formatDouble(favorite.totalCarbsG),
        formatDouble(favorite.totalFatG),
        formatDouble(favorite.totalFiberG),
        favorite.useCount ?? 0,
        favorite.lastUsedAt ? iso8601(favorite.lastUsedAt) : '',
        iso8601(favorite.createdAt),
      ]),
    );
  }

  lines.push('# profile', PROFILE_HEADER);
  for (const [field, value] of profileRows(profile, extras)) {
    lines.push(csvRow([field, value]));
  }

  return lines.join('\n');
}

export function exportFilename(displayName: string): string {
  const slug =
    displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'export';
  return `calsnap-${slug}-export.csv`;
}

export function triggerCSVDownload(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

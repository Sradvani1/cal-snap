'use client';

import { useMemo } from 'react';
import { copy } from '@/lib/copy';
import { localDayKey } from '@/lib/dashboard/date-window';
import { formFieldFocusRingClassName } from '@/lib/design/form-field';
import { typography } from '@/lib/design/typography';
import type { MealEntry } from '@/lib/models/meal-entry';
import { mealBrief } from '@/components/meal-log/MealLogRow';
import { MEAL_TYPE_LABELS } from '@/components/meal-log/meal-type-display';
import { cn } from '@/lib/utils/cn';

interface HistorySearchResultsProps {
  meals: MealEntry[];
  onOpenSheet?: (meal: MealEntry) => void;
}

function formatDay(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HistorySearchResults({ meals, onOpenSheet }: HistorySearchResultsProps) {
  const groups = useMemo(() => {
    const sorted = [...meals].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    const byDay = new Map<string, MealEntry[]>();
    for (const meal of sorted) {
      const dayKey = localDayKey(meal.timestamp);
      const group = byDay.get(dayKey);
      if (group) {
        group.push(meal);
      } else {
        byDay.set(dayKey, [meal]);
      }
    }
    return [...byDay.values()];
  }, [meals]);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={localDayKey(group[0].timestamp)}>
          <h3 className={cn(typography.csCaption, 'mb-2 font-semibold')}>
            {formatDay(group[0].timestamp)}
          </h3>
          <div className="space-y-2">
            {group.map((meal) => (
              <button
                key={meal.id}
                type="button"
                onClick={() => onOpenSheet?.(meal)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg bg-cs-muted/10 px-3 py-2 text-left',
                  formFieldFocusRingClassName,
                )}
              >
                <span className={cn(typography.csCaption, 'min-w-0 truncate text-cs-foreground')}>
                  {mealBrief(meal)}
                </span>
                <span className="shrink-0 text-right">
                  <span className={cn(typography.csCaption, 'block text-cs-muted')}>
                    {MEAL_TYPE_LABELS[meal.mealType]}
                  </span>
                  <span className={cn(typography.csCaption, 'block font-medium tabular-nums text-cs-foreground')}>
                    {meal.totalCalories} {copy('common.macro.kcal')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

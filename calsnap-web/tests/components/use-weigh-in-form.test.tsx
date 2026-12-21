// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import type { UserProfile } from '@/lib/models/user-profile';
import { useWeighInForm } from '@/lib/progress/use-weigh-in-form';
import { toLocalDateInputValue } from '@/lib/utilities/date-input';
import { displayWeight } from '@/lib/utilities/unit-formatters';

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-1',
    name: 'Alex',
    sex: 'male',
    dateOfBirth: new Date(1991, 5, 14),
    heightCm: 178,
    startingWeightKg: 80,
    goalWeightKg: 72,
    goalTargetDate: new Date(2026, 11, 27),
    activityLevel: 'moderatelyActive',
    dailyCalorieTarget: 2285,
    tdee: 2635,
    deficitKcal: 350,
    macroTargetProteinPct: 0.28,
    macroTargetCarbsPct: 0.47,
    macroTargetFatPct: 0.25,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

describe('useWeighInForm', () => {
  it('bounds the date input to today on both sides', () => {
    const { result } = renderHook(() => useWeighInForm(makeProfile(), 80, false));
    const today = toLocalDateInputValue(new Date());

    expect(result.current.minDateInput).toBe(today);
    expect(result.current.maxDateInput).toBe(today);
  });

  it('keeps the weight when switching units', () => {
    const { result } = renderHook(() => useWeighInForm(makeProfile(), 80, false));

    act(() => {
      result.current.setUseLbs(true);
    });

    expect(result.current.weightInput).toBe(String(displayWeight(80, true)));
    expect(result.current.weightKg).toBeCloseTo(80, 1);
  });
});

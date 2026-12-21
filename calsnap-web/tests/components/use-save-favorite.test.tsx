// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { FavoriteMeal } from '@/lib/models/favorite-meal';
import type { MealEntry } from '@/lib/models/meal-entry';
import { useSaveFavorite } from '@/lib/queries/use-save-favorite';
import { queryKeys } from '@/lib/queries/query-keys';
import { saveFavorite } from '@/lib/repositories/favorites';

vi.mock('@/lib/repositories/favorites', () => ({
  saveFavorite: vi.fn(),
}));

const mockedSaveFavorite = vi.mocked(saveFavorite);

function makeMeal(overrides: Partial<MealEntry> = {}): MealEntry {
  return {
    id: 'meal-1',
    userId: 'user-1',
    timestamp: new Date('2026-07-01T12:00:00'),
    mealType: 'breakfast',
    totalCalories: 400,
    totalProteinG: 20,
    totalCarbsG: 50,
    totalFatG: 10,
    totalSaturatedFatG: 2,
    totalUnsaturatedFatG: 8,
    totalFiberG: 3,
    geminiConfidence: 0.9,
    isManuallyAdjusted: false,
    items: [],
    ...overrides,
  };
}

function makeFavorite(id: string): FavoriteMeal {
  return {
    id,
    userId: 'user-1',
    originalMealId: 'some-meal',
    name: 'Old favorite',
    mealType: 'lunch',
    totalCalories: 100,
    totalProteinG: 1,
    totalCarbsG: 1,
    totalFatG: 1,
    totalFiberG: 0,
    items: [],
    useCount: 0,
    lastUsedAt: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };
}

function setup(cachedFavorites?: FavoriteMeal[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  if (cachedFavorites) {
    queryClient.setQueryData(queryKeys.favorites('user-1'), cachedFavorites);
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return {
    queryClient,
    ...renderHook(() => useSaveFavorite('user-1'), { wrapper }),
  };
}

describe('useSaveFavorite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('appends a newly created favorite to an existing cache', async () => {
    mockedSaveFavorite.mockResolvedValue({ id: 'fav-2', created: true });
    const { queryClient, result } = setup([makeFavorite('fav-1')]);

    await act(() => result.current.mutateAsync(makeMeal()));

    const cached = queryClient.getQueryData<FavoriteMeal[]>(queryKeys.favorites('user-1'));
    expect(cached?.map((favorite) => favorite.id)).toEqual(['fav-2', 'fav-1']);
  });

  it('does not fabricate a favorites cache when none exists', async () => {
    mockedSaveFavorite.mockResolvedValue({ id: 'fav-2', created: true });
    const { queryClient, result } = setup();

    await act(() => result.current.mutateAsync(makeMeal()));

    expect(queryClient.getQueryData(queryKeys.favorites('user-1'))).toBeUndefined();
  });

  it('leaves the cache untouched when the save was deduped', async () => {
    mockedSaveFavorite.mockResolvedValue({ id: 'fav-1', created: false });
    const { queryClient, result } = setup([makeFavorite('fav-1')]);

    await act(() => result.current.mutateAsync(makeMeal()));

    const cached = queryClient.getQueryData<FavoriteMeal[]>(queryKeys.favorites('user-1'));
    expect(cached?.map((favorite) => favorite.id)).toEqual(['fav-1']);
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MealEntry } from '@/lib/models/meal-entry';

const mocks = vi.hoisted(() => ({
  logMeal: vi.fn(),
  saveFavorite: vi.fn(),
  updateFavoriteFromMeal: vi.fn(),
  discard: vi.fn(),
  reAnalyze: vi.fn(),
  setLogError: vi.fn(),
  setHasUnsavedWork: vi.fn(),
  registerNavigationHandler: vi.fn(),
  setHidden: vi.fn(),
  makeMealEntry: vi.fn(),
}));

vi.mock('@/lib/auth/auth-context', () => ({
  useAuth: () => ({ user: { uid: 'user-1' } }),
}));

vi.mock('@/lib/queries/use-log-meal', () => ({
  useLogMeal: () => ({ mutateAsync: mocks.logMeal, isPending: false }),
}));

vi.mock('@/lib/queries/use-save-favorite', () => ({
  useSaveFavorite: () => ({ mutateAsync: mocks.saveFavorite, isPending: false }),
}));

vi.mock('@/lib/repositories/favorites', () => ({
  updateFavoriteFromMeal: mocks.updateFavoriteFromMeal,
}));

vi.mock('@/lib/scanner/unsaved-work-context', () => ({
  useUnsavedWork: () => ({
    setHasUnsavedWork: mocks.setHasUnsavedWork,
    registerNavigationHandler: mocks.registerNavigationHandler,
  }),
}));

vi.mock('@/lib/app/nav-visibility-context', () => ({
  useNavVisibility: () => ({ setHidden: mocks.setHidden, hidden: false }),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/scanner/use-meal-scanner', () => ({
  useMealScanner: () => ({
    phase: 'results',
    previewUrl: null,
    preparedPhoto: null,
    textDescription: '',
    setTextDescription: vi.fn(),
    editableItems: [],
    mealType: 'lunch',
    setMealType: vi.fn(),
    scannerError: null,
    estimationNotes: 'Estimated from the plate.',
    logError: null,
    setLogError: mocks.setLogError,
    totals: {
      totalCalories: 0,
      totalProteinG: 0,
      totalCarbsG: 0,
      totalFatG: 0,
      totalSaturatedFatG: 0,
      totalUnsaturatedFatG: 0,
      totalFiberG: 0,
    },
    overallConfidence: 0.9,
    allItemsFlagged: false,
    canLog: true,
    canAnalyze: true,
    hasUnsavedWork: true,
    selectPhoto: vi.fn(),
    analyze: vi.fn(),
    applyAnalysis: vi.fn(),
    updateItemWeight: vi.fn(),
    deleteItem: vi.fn(),
    makeMealEntry: mocks.makeMealEntry,
    discard: mocks.discard,
    reAnalyze: mocks.reAnalyze,
    retryAnalyze: vi.fn(),
    cancelAnalysis: vi.fn(),
  }),
}));

import ScanPage from '@/app/(app)/scan/page';

function baseMeal(id: string): MealEntry {
  return {
    id,
    userId: 'user-1',
    timestamp: new Date('2026-12-20T12:00:00'),
    mealType: 'lunch',
    totalCalories: 320,
    totalProteinG: 20,
    totalCarbsG: 30,
    totalFatG: 10,
    totalSaturatedFatG: 3,
    totalUnsaturatedFatG: 7,
    totalFiberG: 4,
    geminiConfidence: 0.9,
    isManuallyAdjusted: false,
    items: [],
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ScanPage />
    </QueryClientProvider>,
  );
}

describe('scan page favorite flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    mocks.makeMealEntry.mockImplementation((mealId?: string) => baseMeal(mealId ?? 'generated-meal-id'));
    mocks.saveFavorite.mockResolvedValue({ id: 'fav-1', created: true });
    mocks.logMeal.mockResolvedValue(undefined);
    mocks.updateFavoriteFromMeal.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('logs the scan with the favorite id and syncs the favorite content', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Save to Favorites' }));
    await waitFor(() => expect(mocks.saveFavorite).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Log' }));
    await waitFor(() => expect(mocks.logMeal).toHaveBeenCalledTimes(1));

    const savedMeal = mocks.saveFavorite.mock.calls[0][0] as MealEntry;
    const loggedEntry = (mocks.logMeal.mock.calls[0][0] as { entry: MealEntry }).entry;
    expect(loggedEntry.id).toBe(savedMeal.id);

    await waitFor(() =>
      expect(mocks.updateFavoriteFromMeal).toHaveBeenCalledWith('user-1', 'fav-1', loggedEntry),
    );
  });

  it('ignores a second Log tap while the first is finalizing', async () => {
    let resolveLog: () => void = () => {};
    mocks.logMeal.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLog = resolve;
        }),
    );
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Log' }));
    await waitFor(() => expect(mocks.logMeal).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Log' }));
    expect(mocks.logMeal).toHaveBeenCalledTimes(1);

    resolveLog();
    await waitFor(() => expect(mocks.discard).toHaveBeenCalledTimes(1));
  });
});

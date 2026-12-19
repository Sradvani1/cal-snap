import type { QueryClient } from '@tanstack/react-query';
import { invalidateAnalyticsQueries } from '@/lib/queries/invalidate-analytics';
import { queryKeys } from '@/lib/queries/query-keys';

export function invalidateMealQueries(
  queryClient: QueryClient,
  uid: string,
  dayKey: string,
  mealId?: string,
): void {
  void queryClient.invalidateQueries({
    queryKey: queryKeys.todaysMeals(uid, dayKey),
  });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.allMeals(uid),
  });
  if (mealId) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.meal(uid, mealId),
    });
  }
  invalidateAnalyticsQueries(queryClient, uid);
}

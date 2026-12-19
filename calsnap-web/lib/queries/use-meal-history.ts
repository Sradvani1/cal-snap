'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchAllMeals } from '@/lib/repositories/meals';
import { queryKeys } from '@/lib/queries/query-keys';

/**
 * All of the user's meals, newest first. Disabled unless `enabled` so the
 * full-history read only happens while a history search is actually active;
 * cached for 5 minutes and invalidated by meal create/update/delete paths.
 */
export function useMealHistory(uid: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.allMeals(uid ?? ''),
    queryFn: () => fetchAllMeals(uid!, false),
    enabled: Boolean(uid) && enabled,
    staleTime: 5 * 60_000,
  });
}

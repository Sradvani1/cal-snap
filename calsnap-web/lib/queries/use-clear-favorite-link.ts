'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { notSignedInError } from '@/lib/copy/errors';
import { queryKeys } from '@/lib/queries/query-keys';
import { clearMealSourceFavoriteId } from '@/lib/repositories/meals';

/**
 * Unlinks a meal from the favorite it was logged from without deleting the
 * favorite. Meals that are the origin of a favorite are unfavorited by
 * deleting that favorite instead.
 */
export function useClearFavoriteLink(uid: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (mealId: string) => {
      if (!uid) {
        throw notSignedInError();
      }
      await clearMealSourceFavoriteId(uid, mealId);
      return mealId;
    },
    onSuccess: (mealId) => {
      if (!uid) {
        return;
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.meal(uid, mealId) });
      void queryClient.invalidateQueries({ queryKey: ['todaysMeals', uid] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allMeals(uid) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites(uid) });
    },
  });
}

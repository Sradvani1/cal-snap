'use client';

import { useMutation } from '@tanstack/react-query';
import { notSignedInError } from '@/lib/copy/errors';
import type { ProfileWithExtras } from '@/lib/repositories/profile';
import { fetchFavorites } from '@/lib/repositories/favorites';
import { fetchAllMeals } from '@/lib/repositories/meals';
import { fetchAllWeighIns } from '@/lib/repositories/weigh-ins';
import {
  exportFilename,
  makeCSV,
  triggerCSVDownload,
} from '@/lib/services/data-export';

export function useExportData(
  uid: string | undefined,
  profileData: ProfileWithExtras | null,
) {
  return useMutation({
    mutationFn: async (): Promise<void> => {
      if (!uid || !profileData) {
        throw notSignedInError();
      }
      const [meals, weighIns, favorites] = await Promise.all([
        fetchAllMeals(uid, true),
        fetchAllWeighIns(uid, false),
        fetchFavorites(uid),
      ]);
      const csv = makeCSV({
        meals,
        weighIns,
        favorites,
        profile: profileData.profile,
        extras: profileData.extras,
      });
      triggerCSVDownload(csv, exportFilename(profileData.profile.name));
    },
  });
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { useNow } from '@/lib/hooks/use-now';
import { AnalyticsDateRange } from '@/lib/analytics/analytics-types';
import { buildAnalyticsSnapshot } from '@/lib/analytics/build-analytics-snapshot';
import { useAnalyticsMeals } from '@/lib/queries/use-analytics-meals';
import { useAnalyticsTimeframe } from '@/lib/queries/use-analytics-timeframe';
import { usePlateauAlert } from '@/lib/queries/use-plateau-alert';
import { useProfile } from '@/lib/queries/use-profile';
import { InlineErrorMessage } from '@/components/design/InlineErrorMessage';
import { AnalyticsCustomRangeSheet } from '@/components/analytics/AnalyticsCustomRangeSheet';
import { AnalyticsTimeframePicker } from '@/components/analytics/AnalyticsTimeframePicker';
import { DietaryAnalyticsSection } from '@/components/analytics/DietaryAnalyticsSection';
import { PlateauAlertSheet } from '@/components/dashboard/PlateauAlertSheet';
import { WeighInSheet } from '@/components/progress/WeighInSheet';
import { WeightProgressView } from '@/components/progress/WeightProgressView';
import { layout } from '@/lib/design/layout';
import { cn } from '@/lib/utils/cn';

function ProgressContent({ uid }: { uid: string | undefined }) {
  const plateau = usePlateauAlert(uid, { weighInSource: 'all' });
  const profileQuery = useProfile(uid);
  const [showWeighInSheet, setShowWeighInSheet] = useState(false);

  const referenceDate = useNow();
  const timeframe = useAnalyticsTimeframe();
  const mealsQuery = useAnalyticsMeals(uid, timeframe.selectedRange, referenceDate);

  const profile = profileQuery.data?.profile;
  const profileExtras = profileQuery.data?.extras;

  const snapshot = useMemo(() => {
    if (!profile || !mealsQuery.data) return null;
    return buildAnalyticsSnapshot({
      meals: mealsQuery.data,
      profile,
      range: timeframe.selectedRange,
      referenceDate,
    });
  }, [profile, mealsQuery.data, timeframe.selectedRange, referenceDate]);

  const chartWindowStart = useMemo(
    () => AnalyticsDateRange.resolvedStart(timeframe.selectedRange, referenceDate),
    [timeframe.selectedRange, referenceDate],
  );
  const chartWindowEnd = useMemo(() => {
    // Exclusive: start of the day after the window end. Dates are local midnights
    // but weigh-ins are stored at local noon, so an inclusive midnight end bound
    // would drop the end date's weigh-in.
    const end = AnalyticsDateRange.resolvedEnd(timeframe.selectedRange, referenceDate);
    end.setDate(end.getDate() + 1);
    return end;
  }, [timeframe.selectedRange, referenceDate]);

  const hasProfile = profile !== undefined;

  // Deep link from the Dashboard calorie ring (/progress#dietary). Keyed on the
  // boolean so profile refetches (new object identity) don't re-scroll; the
  // dietary section first renders once the profile is present.
  useEffect(() => {
    if (!hasProfile) return;
    if (window.location.hash === '#dietary') {
      document.getElementById('dietary')?.scrollIntoView({ block: 'start' });
    }
  }, [hasProfile]);

  const customRangeStart =
    timeframe.selectedRange.kind === 'custom'
      ? timeframe.selectedRange.start
      : AnalyticsDateRange.resolvedStart(timeframe.selectedRange, referenceDate);
  const customRangeEnd =
    timeframe.selectedRange.kind === 'custom'
      ? timeframe.selectedRange.end
      : AnalyticsDateRange.resolvedEnd(timeframe.selectedRange, referenceDate);

  return (
    <>
      <div className={cn(layout.pageShell, 'py-8', layout.content.bottomPadding)}>
        {plateau.actionError && <InlineErrorMessage message={plateau.actionError} />}
        {uid ? (
          <>
            <WeightProgressView
              uid={uid}
              onLogWeighIn={() => setShowWeighInSheet(true)}
              chartWindowStart={chartWindowStart}
              chartWindowEnd={chartWindowEnd}
              timeframePicker={
                <AnalyticsTimeframePicker
                  selectedPreset={timeframe.timeframePreset}
                  onPresetChange={timeframe.handlePresetChange}
                />
              }
            />
            {profile ? (
              <DietaryAnalyticsSection
                snapshot={snapshot}
                isLoading={mealsQuery.isLoading && !snapshot}
                hasLoadError={mealsQuery.isError && !snapshot}
              />
            ) : null}
          </>
        ) : null}
      </div>

      {profile && profileExtras && uid && (
        <WeighInSheet
          open={showWeighInSheet}
          uid={uid}
          profile={profile}
          profileExtras={profileExtras}
          onClose={() => setShowWeighInSheet(false)}
          onSaved={() => setShowWeighInSheet(false)}
        />
      )}

      <PlateauAlertSheet
        open={plateau.showPlateauAlert}
        onDietBreak={() => void plateau.applyDietBreak()}
        onSmallReduction={() => void plateau.applySmallReduction()}
        onDismiss={plateau.dismissPlateauAlert}
      />

      {timeframe.customSheetOpen && (
        <AnalyticsCustomRangeSheet
          open={timeframe.customSheetOpen}
          initialStart={customRangeStart}
          initialEnd={customRangeEnd}
          onApply={timeframe.handleCustomApply}
          onClose={timeframe.revertCustomPresetIfNeeded}
        />
      )}
    </>
  );
}

export default function ProgressPage() {
  const { user } = useAuth();
  return <ProgressContent key={user?.uid ?? 'signed-out'} uid={user?.uid} />;
}

'use client';
import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { InlineErrorMessage } from '@/components/design/InlineErrorMessage';
import { PrimaryButton } from '@/components/design/PrimaryButton';
import {
  WeightProgressBar,
  WeightProgressBarSkeleton,
} from '@/components/progress/WeightProgressBar';
import {
  WeightProgressHeader,
  WeightProgressHeaderSkeleton,
} from '@/components/progress/WeightProgressHeader';
import {
  WeightProgressStatsGrid,
  WeightProgressStatsGridSkeleton,
} from '@/components/progress/WeightProgressStatsGrid';
import {
  RecentWeighInsStrip,
  RecentWeighInsStripSkeleton,
} from '@/components/progress/RecentWeighInsStrip';
import { copy } from '@/lib/copy';
import { typography } from '@/lib/design/typography';
import { useProgress } from '@/lib/queries/use-progress';

const WeightProgressChart = dynamic(
  () =>
    import('@/components/progress/WeightProgressChart').then((m) => ({
      default: m.WeightProgressChart,
    })),
  { ssr: false, loading: () => <WeightProgressChartSkeleton /> },
);

function WeightProgressChartSkeleton() {
  return (
    <div className="h-[272px] animate-pulse rounded-2xl border border-cs-border bg-cs-muted/20" />
  );
}

interface WeightProgressViewProps {
  uid: string;
  onLogWeighIn: () => void;
  presentation?: 'full' | 'embedded';
  /** Inclusive start of the chart window; stats always use all weigh-ins. */
  chartWindowStart?: Date;
  /** Exclusive end for actual weigh-ins — start of the day after the window end. */
  chartWindowEnd?: Date;
  /** Rendered between the progress bar and the chart (shared timeframe picker). */
  timeframePicker?: ReactNode;
}

export function WeightProgressView({
  uid,
  onLogWeighIn,
  presentation = 'full',
  chartWindowStart,
  chartWindowEnd,
  timeframePicker,
}: WeightProgressViewProps) {
  const progress = useProgress(uid);

  if (progress.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <WeightProgressHeaderSkeleton />
        <WeightProgressBarSkeleton />
        <WeightProgressChartSkeleton />
        <WeightProgressStatsGridSkeleton />
        <RecentWeighInsStripSkeleton />
      </div>
    );
  }

  if (
    progress.profileLoadFailed ||
    progress.weighInsLoadFailed ||
    !progress.profile ||
    !progress.stats
  ) {
    return (
      <div className="flex flex-col gap-6">
        {timeframePicker}
        <InlineErrorMessage message={copy('progress.error.loadFailed')} />
      </div>
    );
  }

  const { profile, stats, useLbs } = progress;
  const isEmbedded = presentation === 'embedded';

  const windowStartMs = chartWindowStart?.getTime();
  const windowEndMs = chartWindowEnd?.getTime();
  const chartWeighIns = stats.chartWeighInsAscending.filter((entry) => {
    const time = entry.date.getTime();
    return (
      (windowStartMs === undefined || time >= windowStartMs) &&
      (windowEndMs === undefined || time < windowEndMs)
    );
  });
  const chartProjectionPoints =
    windowStartMs === undefined
      ? stats.projectionPoints
      : stats.projectionPoints.filter((point) => point.date.getTime() >= windowStartMs);
  const hasWeighInsOutsideWindow =
    stats.chartWeighInsAscending.length > 0 && chartWeighIns.length === 0;
  const firstPointBaselineKg =
    windowStartMs === undefined
      ? undefined
      : [...stats.chartWeighInsAscending].reverse().find((entry) => entry.date.getTime() < windowStartMs)
          ?.weightKg;

  return (
    <div className="flex flex-col gap-6">
      {progress.error && (
        <InlineErrorMessage message={copy('progress.error.partialLoad')} />
      )}

      {!isEmbedded && (
        <div className="flex items-center justify-between">
          <h1 className={typography.csCardTitle}>{copy('progress.title')}</h1>
          <PrimaryButton type="button" onClick={onLogWeighIn} className="min-h-11">
            {copy('progress.logWeighIn')}
          </PrimaryButton>
        </div>
      )}

      <WeightProgressHeader
        currentWeightKg={stats.currentWeightKg}
        startingWeightKg={profile.startingWeightKg}
        goalWeightKg={profile.goalWeightKg}
        useLbs={useLbs}
      />

      <WeightProgressBar
        progressFraction={stats.progressFraction}
        ariaValueText={progress.progressAriaValue}
      />

      {timeframePicker}

      <WeightProgressChart
        weighIns={chartWeighIns}
        projectionPoints={chartProjectionPoints}
        startingWeightKg={profile.startingWeightKg}
        goalWeightKg={profile.goalWeightKg}
        useLbs={useLbs}
        ariaLabel={progress.chartAriaLabel}
        onLogWeighIn={onLogWeighIn}
        hasWeighInsOutsideWindow={hasWeighInsOutsideWindow}
        firstPointBaselineKg={firstPointBaselineKg}
      />

      <WeightProgressStatsGrid
        lostSoFarLabel={progress.formatWeightDisplay(stats.lostSoFarKg)}
        toGoalLabel={progress.formatWeightDisplay(stats.toGoalKg)}
        weeklyRateLabel={progress.formatWeeklyRate()}
        projectedDateLabel={progress.formatEstimatedGoalDate()}
      />

      {progress.weighIns.length > 0 && (
        <section>
          <h2 className={`${typography.csCardTitle} mb-3`}>{copy('progress.recent.title')}</h2>
          <RecentWeighInsStrip weighIns={progress.weighIns} useLbs={useLbs} />
        </section>
      )}
    </div>
  );
}

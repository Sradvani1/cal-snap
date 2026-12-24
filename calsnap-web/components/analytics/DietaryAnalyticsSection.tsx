'use client';

import dynamic from 'next/dynamic';
import { EmptyStateView } from '@/components/design/EmptyStateView';
import { ErrorBoundary } from '@/components/design/ErrorBoundary';
import { InlineErrorMessage } from '@/components/design/InlineErrorMessage';
import { SectionCardSkeleton } from '@/components/design/SectionCard';
import type { AnalyticsTimeframePreset } from '@/lib/analytics/analytics-types';
import type { AnalyticsSnapshot } from '@/lib/analytics/build-analytics-snapshot';
import { AnalyticsTimeframePicker } from '@/components/analytics/AnalyticsTimeframePicker';
import { copy } from '@/lib/copy';
import { typography } from '@/lib/design/typography';
import { cn } from '@/lib/utils/cn';

const CalorieAdherenceSection = dynamic(
  () =>
    import('@/components/analytics/CalorieAdherenceSection').then((m) => ({
      default: m.CalorieAdherenceSection,
    })),
  { ssr: false, loading: () => <SectionCardSkeleton /> },
);

const MacroTrendsSection = dynamic(
  () =>
    import('@/components/analytics/MacroTrendsSection').then((m) => ({
      default: m.MacroTrendsSection,
    })),
  { ssr: false, loading: () => <SectionCardSkeleton /> },
);

const FiberSection = dynamic(
  () =>
    import('@/components/analytics/FiberSection').then((m) => ({
      default: m.FiberSection,
    })),
  { ssr: false, loading: () => <SectionCardSkeleton /> },
);

interface DietaryAnalyticsSectionProps {
  snapshot: AnalyticsSnapshot | null;
  isLoading: boolean;
  hasLoadError: boolean;
  timeframePreset: AnalyticsTimeframePreset;
  onTimeframePresetChange: (preset: AnalyticsTimeframePreset) => void;
}

export function DietaryAnalyticsSection({
  snapshot,
  isLoading,
  hasLoadError,
  timeframePreset,
  onTimeframePresetChange,
}: DietaryAnalyticsSectionProps) {
  return (
    <div id="dietary" className="mt-10 flex scroll-mt-4 flex-col gap-6">
      <h2 className={cn(typography.csCardTitle, 'text-xl')}>
        {copy('analytics.title')}
      </h2>

      <AnalyticsTimeframePicker
        selectedPreset={timeframePreset}
        onPresetChange={onTimeframePresetChange}
      />

      {hasLoadError && !snapshot && (
        <InlineErrorMessage message={copy('analytics.error.loadFailed')} />
      )}

      {isLoading && !snapshot && (
        <div className="flex flex-col gap-6">
          <SectionCardSkeleton />
          <SectionCardSkeleton />
          <SectionCardSkeleton />
        </div>
      )}

      {snapshot && !snapshot.hasEnoughLoggedDays && (
        <EmptyStateView
          icon="📊"
          titleKey="analytics.empty.title"
          messageKey="analytics.empty.body"
          actionTitleKey="analytics.empty.action"
          actionHref="/scan"
        />
      )}

      {snapshot && snapshot.hasEnoughLoggedDays && (
        <div className="flex flex-col gap-6">
          <ErrorBoundary>
            <CalorieAdherenceSection
              chartDailySeries={snapshot.chartDailySeries}
              calorieTarget={snapshot.calorieTarget}
              averageDailyCalories={snapshot.averageDailyCalories}
              adherencePct={snapshot.adherencePct}
            />
          </ErrorBoundary>
          <ErrorBoundary>
            <MacroTrendsSection
              chartDailySeries={snapshot.chartDailySeries}
              calorieTarget={snapshot.calorieTarget}
            />
          </ErrorBoundary>
          <ErrorBoundary>
            <FiberSection
              chartDailySeries={snapshot.chartDailySeries}
              fiberTargetG={snapshot.fiberTargetG}
              daysMeetingFiberTarget={snapshot.daysMeetingFiberTarget}
              loggedDayCount={snapshot.loggedDayCount}
            />
          </ErrorBoundary>
        </div>
      )}
    </div>
  );
}

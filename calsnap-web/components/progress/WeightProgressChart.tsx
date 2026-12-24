'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyStateView } from '@/components/design/EmptyStateView';
import type { WeighIn } from '@/lib/models/weigh-in';
import { copy } from '@/lib/copy';
import { useChartColors } from '@/lib/design/use-chart-colors';
import { useReducedMotion } from '@/lib/design/motion';
import { typography } from '@/lib/design/typography';
import {
  compareWeighInsChronological,
  formatWeightChange,
} from '@/lib/progress/progress-stats';
import {
  displayWeight,
  formatDateShort,
  formatWeight,
} from '@/lib/utilities/unit-formatters';
import { cn } from '@/lib/utils/cn';

interface WeightProgressChartProps {
  weighIns: WeighIn[];
  useLbs: boolean;
  ariaLabel: string;
  onLogWeighIn?: () => void;
}

interface ChartPoint {
  id: string;
  dateMs: number;
  dateLabel: string;
  actual: number;
  actualLabel: string;
  deltaLabel?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0].payload;
  return (
    <div
      className="rounded-lg border border-cs-border bg-cs-surface px-3 py-2 text-xs shadow-sm"
      role="presentation"
    >
      <p className="font-semibold text-cs-foreground">{point.dateLabel}</p>
      <p className="mt-1 text-cs-muted">
        {copy('progress.header.current')}: {point.actualLabel}
      </p>
      {point.deltaLabel && <p className="text-cs-muted">{point.deltaLabel}</p>}
    </div>
  );
}

/** Renders axis weight labels cleanly: 70, 70.5, 176.4 (no trailing ".0"). */
function formatAxisWeight(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}

export function WeightProgressChart({
  weighIns,
  useLbs,
  ariaLabel,
  onLogWeighIn,
}: WeightProgressChartProps) {
  const chartColors = useChartColors();
  const reducedMotion = useReducedMotion();

  if (weighIns.length === 0) {
    if (onLogWeighIn) {
      return (
        <EmptyStateView
          icon="📈"
          titleKey="progress.chart.empty"
          messageKey="progress.history.empty"
          actionTitleKey="progress.chart.firstWeighIn"
          onAction={onLogWeighIn}
        />
      );
    }

    return (
      <div
        className={cn(
          typography.csCaption,
          'rounded-2xl border border-cs-border bg-cs-surface p-8 text-center shadow-sm dark:shadow-none',
        )}
      >
        {copy('progress.chart.empty')}
      </div>
    );
  }

  const actualSorted = [...weighIns].sort(compareWeighInsChronological);
  const chartData: ChartPoint[] = actualSorted.map((entry, index) => {
    const previous = actualSorted[index - 1];
    return {
      id: entry.id,
      dateMs: entry.date.getTime(),
      dateLabel: formatDateShort(entry.date),
      actual: displayWeight(entry.weightKg, useLbs),
      actualLabel: formatWeight(entry.weightKg, useLbs),
      deltaLabel: previous
        ? copy('progress.chart.tooltip.deltaFromPrevious', {
            change: formatWeightChange(entry.weightKg - previous.weightKg, useLbs),
          })
        : undefined,
    };
  });

  return (
    <div
      className="rounded-2xl border border-cs-border bg-cs-surface p-4 shadow-sm dark:shadow-none"
      role="img"
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-cs-border" />
          <Tooltip content={<ChartTooltip />} />
          <XAxis
            dataKey="dateLabel"
            tick={{ fontSize: 11, fill: chartColors.muted }}
            interval="preserveStartEnd"
            allowDuplicatedCategory
          />
          <YAxis
            tick={{ fontSize: 11, fill: chartColors.muted }}
            domain={['auto', 'auto']}
            width={40}
            tickFormatter={formatAxisWeight}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke={chartColors.foreground}
            strokeWidth={2}
            dot={{ r: 4, fill: chartColors.foreground }}
            connectNulls={false}
            isAnimationActive={!reducedMotion}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

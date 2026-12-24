import { copy } from '@/lib/copy';
import { typography } from '@/lib/design/typography';
import type { WeighIn } from '@/lib/models/weigh-in';
import {
  formatWeightChange,
  sortWeighInsNewestFirst,
} from '@/lib/progress/progress-stats';
import { formatWeight } from '@/lib/utilities/unit-formatters';
import { cn } from '@/lib/utils/cn';

const RECENT_COUNT = 5;

interface RecentWeighInsStripProps {
  weighIns: WeighIn[];
  useLbs: boolean;
}

function formatRecentDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function RecentWeighInsStrip({ weighIns, useLbs }: RecentWeighInsStripProps) {
  if (weighIns.length === 0) {
    return null;
  }

  const sorted = sortWeighInsNewestFirst(weighIns);
  const visible = sorted.slice(0, RECENT_COUNT);

  return (
    <ul className="divide-y divide-cs-border rounded-2xl border border-cs-border bg-cs-surface shadow-sm dark:shadow-none">
      {visible.map((entry, index) => {
        const previous = sorted[index + 1];
        return (
          <li key={entry.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className={cn(typography.csMacroLabel, 'text-sm')}>
                {formatRecentDate(entry.date)}
              </p>
              {previous && (
                <p className={typography.csCaption}>
                  {copy('progress.chart.tooltip.deltaFromPrevious', {
                    change: formatWeightChange(entry.weightKg - previous.weightKg, useLbs),
                  })}
                </p>
              )}
            </div>
            <p className="text-sm font-semibold tabular-nums text-cs-foreground">
              {formatWeight(entry.weightKg, useLbs)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function RecentWeighInsStripSkeleton() {
  return (
    <div className="space-y-2">
      {[0, 1, 2].map((key) => (
        <div key={key} className="h-14 animate-pulse rounded-lg bg-cs-muted/20" />
      ))}
    </div>
  );
}

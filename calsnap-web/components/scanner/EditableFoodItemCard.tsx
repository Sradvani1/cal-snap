'use client';

import { ExtensibleWeightSlider } from '@/components/design/ExtensibleWeightSlider';
import { copy } from '@/lib/copy';
import type { EditableFoodItem } from '@/lib/scanner/editable-food-item';
import { typography } from '@/lib/design/typography';
import { cn } from '@/lib/utils/cn';

interface EditableFoodItemCardProps {
  item: EditableFoodItem;
  onWeightChange: (id: string, weightG: number) => void;
  onDelete: (id: string) => void;
}

export function EditableFoodItemCard({
  item,
  onWeightChange,
  onDelete,
}: EditableFoodItemCardProps) {
  const grams = copy('common.macro.grams');
  const kcal = copy('common.macro.kcal');
  const showMacros =
    item.proteinG > 0 || item.carbsG > 0 || item.fatG > 0 || item.fiberG > 0;

  return (
    <div className="rounded-xl border border-cs-border bg-cs-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className={cn(typography.csBody, 'font-medium')}>{item.name}</p>
          <p className={typography.csCaption}>
            {Math.round(item.weightG)}
            {grams} · {Math.round(item.calories)} {kcal}
          </p>
          {showMacros && (
            <p className="mt-1 text-xs text-cs-muted">
              {copy('common.macro.protein')} {Math.round(item.proteinG)}
              {grams} · {copy('common.macro.carbs')} {Math.round(item.carbsG)}
              {grams} · {copy('common.macro.fat')} {Math.round(item.fatG)}
              {grams} · {copy('common.macro.fiber')} {Math.round(item.fiberG)}
              {grams}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-sm text-cs-muted hover:bg-cs-muted/10"
          aria-label={copy('scanner.item.delete', { name: item.name })}
        >
          ✕
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        {item.originalWeightG > 0 && item.weightG > 0 && (
          <ExtensibleWeightSlider
            originalWeightG={item.originalWeightG}
            value={item.weightG}
            onChange={(weightG) => onWeightChange(item.id, weightG)}
            className="flex-1 accent-cs-primary"
            ariaLabel={copy('scanner.item.weight', { name: item.name })}
          />
        )}
        <span className="w-12 shrink-0 text-right text-sm tabular-nums text-cs-muted">
          {Math.round(item.weightG)}
          {grams}
        </span>
      </div>
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { Drawer } from 'vaul';
import { EmptyStateView } from '@/components/design/EmptyStateView';
import { FavoritesGrid } from '@/components/favorites/FavoritesGrid';
import { FavoritesSearchBar } from '@/components/favorites/FavoritesSearchBar';
import { copy } from '@/lib/copy';
import { filterFavoriteMeals } from '@/lib/favorites/filter-favorites';
import type { FavoriteMeal } from '@/lib/models/favorite-meal';

interface FavoriteMealPickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  favorites: FavoriteMeal[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onUse: (favorite: FavoriteMeal) => void;
}

export function FavoriteMealPickerSheet({
  open,
  onOpenChange,
  favorites,
  isLoading,
  isError,
  onUse,
}: FavoriteMealPickerSheetProps) {
  const [query, setQuery] = useState('');
  // Reset the query when the sheet closes. Render-phase adjustment (not an
  // effect, which the react-hooks lint rule forbids) so closes triggered by
  // the parent — e.g. selecting a favorite — are handled too.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setQuery('');
  }

  const visibleFavorites = useMemo(
    () => filterFavoriteMeals(favorites ?? [], query),
    [favorites, query],
  );
  const searchActive = query.trim().length > 0;
  const hasFavorites = (favorites?.length ?? 0) > 0;
  const showNoResults =
    hasFavorites && searchActive && !isLoading && !isError && visibleFavorites.length === 0;

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/40" />
        <Drawer.Content
          className="fixed left-0 right-0 top-36 flex max-h-[65vh] flex-col rounded-t-2xl bg-cs-surface"
          style={{ bottom: 'var(--app-tab-bar-content-height, 0px)' }}
          aria-describedby={undefined}
        >
          <div className="mx-auto mt-2 h-1.5 w-12 flex-shrink-0 rounded-full bg-cs-muted/30" />
          <div className="flex-shrink-0 space-y-3 px-6 pb-3 pt-4">
            <Drawer.Title asChild>
              <h2 className="text-base font-semibold text-cs-foreground">
                {copy('mealLog.favorites.choose')}
              </h2>
            </Drawer.Title>
            {hasFavorites && (
              <FavoritesSearchBar id="favorite-picker-search" value={query} onChange={setQuery} />
            )}
          </div>
          <div
            className="overflow-y-auto px-6"
            style={{ paddingBottom: 'calc(var(--app-tab-bar-content-height, 0px) + 0.5rem)' }}
          >
            {showNoResults ? (
              <EmptyStateView
                icon="🔍"
                titleKey="mealLog.favorites.noResultsTitle"
                messageKey="mealLog.favorites.noResults"
                messageParams={{ query: query.trim() }}
              />
            ) : (
              <FavoritesGrid
                favorites={visibleFavorites}
                isLoading={isLoading}
                isError={isError}
                onUse={onUse}
              />
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

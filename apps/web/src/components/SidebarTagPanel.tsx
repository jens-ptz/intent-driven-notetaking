import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import {
  cooccurringTags,
  FAVORITE_PSEUDO_TAG,
  filterNotesByTags,
  privateNotesPath,
  RECENT_PSEUDO_TAG,
  tagCombinationPath,
} from '@/lib/tag-selection';
import { Input } from '@/components/ui/input';
import type { Universe } from './Layout';

const PAGE_SIZE = 20;

export interface SidebarTagPanelProps {
  universe: Universe;
  selectedTags: readonly string[];
  showSelectedTags?: boolean;
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onClearTags: () => void;
  onNavigate: () => void;
}

export function SidebarTagPanel({
  universe,
  selectedTags,
  showSelectedTags = true,
  onAddTag,
  onRemoveTag,
  onClearTags,
  onNavigate,
}: SidebarTagPanelProps): JSX.Element {
  const { user } = useSession();
  const isPrivate = universe === 'private';
  const selectionKey = selectedTags.join(',');
  const hasSelection = selectedTags.length > 0;
  const favoriteSelected = selectedTags.includes(FAVORITE_PSEUDO_TAG);
  const recentSelected = selectedTags.includes(RECENT_PSEUDO_TAG);

  const [query, setQuery] = useState('');
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setQuery('');
    setPages(1);
  }, [selectionKey, universe]);

  const { data: publicTags } = useQuery({
    queryKey: ['tags', user?.id ?? 'anon'],
    queryFn: () => api.publicTags(),
    enabled: !isPrivate && !hasSelection,
  });

  const { data: matchedPublicNotes } = useQuery({
    queryKey: ['public-feed', 'tags', selectionKey],
    queryFn: () => api.publicFeed({ tags: [...selectedTags] }),
    enabled: !isPrivate && hasSelection,
  });

  const { data: myNotes } = useQuery({
    queryKey: ['my-notes', ''],
    queryFn: () => api.myNotes(),
    enabled: isPrivate,
  });

  const pinnedEntries = useMemo(() => {
    if (!user) {
      return [];
    }
    const entries: Array<{ name: string; noteCount: number; isPseudo: true }> = [];
    const privateMatched = isPrivate
      ? filterNotesByTags(myNotes?.items ?? [], selectedTags)
      : undefined;

    if (!favoriteSelected) {
      if (isPrivate) {
        const count = (privateMatched ?? []).filter((note) => note.isFavorite).length;
        if (!hasSelection || count > 0) {
          entries.push({ name: FAVORITE_PSEUDO_TAG, noteCount: count, isPseudo: true });
        }
      } else if (!hasSelection) {
        entries.push({
          name: FAVORITE_PSEUDO_TAG,
          noteCount: publicTags?.favoriteCount ?? 0,
          isPseudo: true,
        });
      } else {
        const count = (matchedPublicNotes?.items ?? []).filter((note) => note.isFavorite).length;
        if (count > 0) {
          entries.push({ name: FAVORITE_PSEUDO_TAG, noteCount: count, isPseudo: true });
        }
      }
    }

    if (!recentSelected) {
      if (isPrivate) {
        const count = (privateMatched ?? []).filter((note) => note.isRecent).length;
        if (!hasSelection || count > 0) {
          entries.push({ name: RECENT_PSEUDO_TAG, noteCount: count, isPseudo: true });
        }
      } else if (!hasSelection) {
        entries.push({
          name: RECENT_PSEUDO_TAG,
          noteCount: publicTags?.recentCount ?? 0,
          isPseudo: true,
        });
      } else {
        const count = (matchedPublicNotes?.items ?? []).filter((note) => note.isRecent).length;
        if (count > 0) {
          entries.push({ name: RECENT_PSEUDO_TAG, noteCount: count, isPseudo: true });
        }
      }
    }

    return entries;
  }, [
    user,
    favoriteSelected,
    recentSelected,
    isPrivate,
    myNotes?.items,
    selectedTags,
    hasSelection,
    publicTags?.favoriteCount,
    publicTags?.recentCount,
    matchedPublicNotes?.items,
  ]);

  const available = useMemo(() => {
    if (isPrivate) {
      const matched = filterNotesByTags(myNotes?.items ?? [], selectedTags);
      return cooccurringTags(matched, selectedTags);
    }
    if (hasSelection) {
      return cooccurringTags(matchedPublicNotes?.items ?? [], selectedTags);
    }
    return [...(publicTags?.items ?? [])]
      .map((tag) => ({ name: tag.name, noteCount: tag.noteCount ?? 0 }))
      .sort((a, b) => b.noteCount - a.noteCount || a.name.localeCompare(b.name));
  }, [isPrivate, myNotes?.items, hasSelection, matchedPublicNotes?.items, selectedTags, publicTags?.items]);

  const trimmedQuery = query.trim().toLowerCase();
  const pinnedVisible = useMemo(() => {
    if (!trimmedQuery) {
      return pinnedEntries;
    }
    return pinnedEntries.filter((entry) => entry.name.includes(trimmedQuery));
  }, [pinnedEntries, trimmedQuery]);

  const filtered = useMemo(() => {
    if (!trimmedQuery) {
      return available;
    }
    return available.filter((tag) => tag.name.toLowerCase().includes(trimmedQuery));
  }, [available, trimmedQuery]);

  const visibleRegular = trimmedQuery ? filtered : filtered.slice(0, PAGE_SIZE * pages);
  const visible = [...pinnedVisible, ...visibleRegular];
  const lastPinnedName = pinnedVisible[pinnedVisible.length - 1]?.name;
  const hasMore = !trimmedQuery && filtered.length > visibleRegular.length;

  function handleFilterKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    const first = visible[0];
    if (!trimmedQuery || !first) {
      return;
    }
    onAddTag(first.name);
  }

  return (
    <div className="space-y-3 px-3 py-4" data-testid="sidebar-panel-tags">
      {showSelectedTags && hasSelection ? (
        <section
          className="space-y-2 border-b pb-3"
          data-testid="sidebar-tag-selected"
          aria-label="Selected tags"
        >
          <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Selected
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {selectedTags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  aria-pressed="true"
                  aria-label={`Remove tag ${tag}`}
                  data-testid="sidebar-tag-chip"
                  data-tag={tag}
                  onClick={() => onRemoveTag(tag)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <span>{tag}</span>
                  <span aria-hidden="true">✕</span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            data-testid="sidebar-tag-clear"
            onClick={onClearTags}
            className="px-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Clear all
          </button>
        </section>
      ) : null}

      <div>
        <label htmlFor="sidebar-tag-filter" className="sr-only">
          Filter tags
        </label>
        <Input
          id="sidebar-tag-filter"
          type="search"
          autoComplete="off"
          placeholder="Filter tags..."
          data-testid="sidebar-tag-filter"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPages(1);
          }}
          onKeyDown={handleFilterKeyDown}
          className="h-8 text-sm"
        />
      </div>

      {trimmedQuery && visible.length === 0 ? (
        <p role="status" data-testid="sidebar-tag-no-match" className="px-2 py-1 text-sm text-muted-foreground">
          No matching tags.
        </p>
      ) : null}

      <ul
        key={`${universe}:${selectionKey}`}
        className="sidebar-list-fade space-y-0.5"
        data-testid="sidebar-tag-list"
      >
        {visible.map((tag) => {
          const isFavoriteTag = tag.name === FAVORITE_PSEUDO_TAG;
          const isRecentTag = tag.name === RECENT_PSEUDO_TAG;
          const isPseudoTag = isFavoriteTag || isRecentTag;
          const labelContent = (
            <span className="flex min-w-0 items-center gap-1.5">
              {isFavoriteTag ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              ) : null}
              {isRecentTag ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15.5 14" />
                </svg>
              ) : null}
              <span className="truncate" data-testid="sidebar-tag-name">
                {tag.name}
              </span>
            </span>
          );
          return (
            <li
              key={tag.name}
              data-testid="sidebar-tag-item"
              data-tag={tag.name}
              data-pseudo={isPseudoTag ? 'true' : undefined}
              className={tag.name === lastPinnedName ? 'mb-1 border-b pb-1' : undefined}
            >
              {hasSelection ? (
                <button
                  type="button"
                  data-testid="sidebar-tag-link"
                  onClick={() => onAddTag(tag.name)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-foreground/85 hover:bg-accent hover:text-accent-foreground"
                >
                  {labelContent}
                  <span
                    className="text-xs text-muted-foreground tabular-nums"
                    data-testid="sidebar-tag-count"
                  >
                    {tag.noteCount}
                  </span>
                </button>
              ) : (
                <Link
                  to={isPrivate ? privateNotesPath([tag.name]) : tagCombinationPath([tag.name])}
                  data-testid="sidebar-tag-link"
                  onClick={onNavigate}
                  className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-foreground/85 hover:bg-accent hover:text-accent-foreground"
                >
                  {labelContent}
                  <span
                    className="text-xs text-muted-foreground tabular-nums"
                    data-testid="sidebar-tag-count"
                  >
                    {tag.noteCount}
                  </span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {hasMore ? (
        <button
          type="button"
          data-testid="sidebar-tag-more"
          onClick={() => setPages((prev) => prev + 1)}
          className="w-full rounded-md px-2.5 py-1.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          Show more
        </button>
      ) : null}
    </div>
  );
}

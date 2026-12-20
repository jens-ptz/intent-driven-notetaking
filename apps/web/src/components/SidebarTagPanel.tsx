import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import {
  cooccurringTags,
  filterNotesByTags,
  privateNotesPath,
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
  const isPrivate = universe === 'private';
  const selectionKey = selectedTags.join(',');
  const hasSelection = selectedTags.length > 0;

  const [query, setQuery] = useState('');
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setQuery('');
    setPages(1);
  }, [selectionKey, universe]);

  const { data: publicTags } = useQuery({
    queryKey: ['tags'],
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
  const filtered = useMemo(() => {
    if (!trimmedQuery) {
      return available;
    }
    return available.filter((tag) => tag.name.toLowerCase().includes(trimmedQuery));
  }, [available, trimmedQuery]);

  const visible = trimmedQuery ? filtered : filtered.slice(0, PAGE_SIZE * pages);
  const hasMore = !trimmedQuery && filtered.length > visible.length;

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

      {trimmedQuery && filtered.length === 0 ? (
        <p role="status" data-testid="sidebar-tag-no-match" className="px-2 py-1 text-sm text-muted-foreground">
          No matching tags.
        </p>
      ) : null}

      <ul
        key={`${universe}:${selectionKey}`}
        className="sidebar-list-fade space-y-0.5"
        data-testid="sidebar-tag-list"
      >
        {visible.map((tag) => (
          <li key={tag.name} data-testid="sidebar-tag-item" data-tag={tag.name}>
            {hasSelection ? (
              <button
                type="button"
                data-testid="sidebar-tag-link"
                onClick={() => onAddTag(tag.name)}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-foreground/85 hover:bg-accent hover:text-accent-foreground"
              >
                <span className="truncate" data-testid="sidebar-tag-name">
                  {tag.name}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums" data-testid="sidebar-tag-count">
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
                <span className="truncate" data-testid="sidebar-tag-name">
                  {tag.name}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums" data-testid="sidebar-tag-count">
                  {tag.noteCount}
                </span>
              </Link>
            )}
          </li>
        ))}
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

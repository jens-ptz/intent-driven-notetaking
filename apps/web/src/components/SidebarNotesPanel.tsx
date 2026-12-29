import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EditorialStatus, NoteTypeView, PublicationState } from '@notes/shared';
import { api } from '../api/client';
import { Input } from '@/components/ui/input';
import { matchesEditorialStatus } from '@/lib/editorial-status';
import { formatNoteDate } from '@/lib/note-summary';
import { noteDetailPath } from '@/lib/note-url';
import { filterNotesByTags, RECENT_PSEUDO_TAG, sortNotesByRecent } from '@/lib/tag-selection';
import type { Universe } from './Layout';

const PAGE_SIZE = 20;

const STATE_LABEL: Record<PublicationState, string> = {
  PRIVATE: 'private',
  PENDING: 'pending',
  PUBLISHED: 'published',
};

interface SidebarNoteRow {
  id: number;
  title: string;
  noteType: NoteTypeView;
  updatedAt: string;
  publishedAt?: string;
  publicationState?: PublicationState;
  editorialStatus?: EditorialStatus;
  lastViewedAt?: string | null;
}

export interface SidebarNotesPanelProps {
  universe: Universe;
  selectedTags: readonly string[];
  selectedStatuses?: readonly EditorialStatus[];
  statusParam?: string;
  currentNoteId: number | undefined;
  showSelectedTags?: boolean;
  listHref?: string;
  onRemoveTag: (tag: string) => void;
  onClearTags: () => void;
  onNavigate: () => void;
}

export function SidebarNotesPanel({
  universe,
  selectedTags,
  selectedStatuses,
  statusParam,
  currentNoteId,
  showSelectedTags = true,
  listHref,
  onRemoveTag,
  onClearTags,
  onNavigate,
}: SidebarNotesPanelProps): JSX.Element {
  const navigate = useNavigate();
  const isPrivate = universe === 'private';
  const hasTags = selectedTags.length > 0;
  const selectionKey = selectedTags.join(',');

  const [query, setQuery] = useState('');
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setQuery('');
    setPages(1);
  }, [selectionKey, universe]);

  const publicQuery = useQuery({
    queryKey: hasTags ? ['public-feed', 'tags', selectionKey] : ['public-feed', ''],
    queryFn: () => (hasTags ? api.publicFeed({ tags: [...selectedTags] }) : api.publicFeed()),
    enabled: !isPrivate,
  });

  const privateQuery = useQuery({
    queryKey: ['my-notes', ''],
    queryFn: () => api.myNotes(),
    enabled: isPrivate,
  });

  const isLoading = isPrivate ? privateQuery.isLoading : publicQuery.isLoading;

  const sorted = useMemo<SidebarNoteRow[]>(() => {
    const items: SidebarNoteRow[] = isPrivate
      ? filterNotesByTags(privateQuery.data?.items ?? [], selectedTags).filter((note) =>
          selectedStatuses ? matchesEditorialStatus(note, selectedStatuses) : true,
        )
      : [...(publicQuery.data?.items ?? [])];
    if (selectedTags.includes(RECENT_PSEUDO_TAG)) {
      return sortNotesByRecent(items);
    }
    return [...items].sort((a, b) => {
      const timeA = Date.parse(a.updatedAt ?? a.publishedAt ?? '');
      const timeB = Date.parse(b.updatedAt ?? b.publishedAt ?? '');
      if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeB !== timeA) {
        return timeB - timeA;
      }
      return b.id - a.id;
    });
  }, [isPrivate, privateQuery.data?.items, publicQuery.data?.items, selectedTags, selectedStatuses]);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!trimmedQuery) {
      return sorted;
    }
    return sorted.filter((note) => note.title.toLowerCase().includes(trimmedQuery));
  }, [sorted, trimmedQuery]);

  const visible = trimmedQuery ? filtered : filtered.slice(0, PAGE_SIZE * pages);
  const hasMore = !trimmedQuery && filtered.length > visible.length;

  function noteHref(note: { id: number; title: string }): string {
    return noteDetailPath(universe, note, selectedTags, isPrivate ? statusParam : undefined);
  }

  function handleFilterKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    const first = visible[0];
    if (!trimmedQuery || !first) {
      return;
    }
    navigate(noteHref(first));
    onNavigate();
  }

  return (
    <div
      // On desktop the add-note button floats over the pane's lower right in
      // the Private universe; leave room so the last entry can scroll clear.
      className={`space-y-3 px-3 pt-4 ${isPrivate ? 'pb-4 lg:pb-20' : 'pb-4'}`}
      data-testid="sidebar-panel-notes"
    >
      {listHref ? (
        <div className="flex items-center justify-between border-b pb-2.5">
          <Link
            to={listHref}
            data-testid="sidebar-notes-list-link"
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6]"
            >
              <line x1="2.5" y1="4" x2="13.5" y2="4" strokeLinecap="round" />
              <line x1="2.5" y1="8" x2="13.5" y2="8" strokeLinecap="round" />
              <line x1="2.5" y1="12" x2="13.5" y2="12" strokeLinecap="round" />
            </svg>
            <span>Back to list</span>
          </Link>
        </div>
      ) : null}
      {showSelectedTags && hasTags ? (
        <section
          className="space-y-2 border-b pb-3"
          data-testid="sidebar-notes-selected"
          aria-label="Selected tags"
        >
          <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Filtered by tags
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {selectedTags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  aria-pressed="true"
                  aria-label={`Remove tag ${tag}`}
                  data-testid="sidebar-notes-tag-chip"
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
            data-testid="sidebar-notes-clear"
            onClick={onClearTags}
            className="px-1 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Clear all
          </button>
        </section>
      ) : null}

      <div>
        <label htmlFor="sidebar-note-filter" className="sr-only">
          Filter notes
        </label>
        <Input
          id="sidebar-note-filter"
          type="search"
          autoComplete="off"
          placeholder="Filter notes..."
          data-testid="sidebar-note-filter"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPages(1);
          }}
          onKeyDown={handleFilterKeyDown}
          className="h-8 text-sm"
        />
      </div>

      {isLoading ? (
        <p className="px-2 py-1 text-xs text-muted-foreground">Loading notes…</p>
      ) : null}

      {trimmedQuery && filtered.length === 0 ? (
        <p role="status" data-testid="sidebar-note-no-match" className="px-2 py-1 text-sm text-muted-foreground">
          No matching notes.
        </p>
      ) : null}

      {!isLoading && !trimmedQuery && sorted.length === 0 ? (
        <p role="status" data-testid="sidebar-note-empty" className="px-2 py-1 text-sm text-muted-foreground">
          {hasTags
            ? 'No matching notes.'
            : isPrivate
              ? 'You have no notes yet.'
              : 'No published notes yet.'}
        </p>
      ) : null}

      <ul
        key={`${universe}:${selectionKey}`}
        className="sidebar-list-fade space-y-0.5"
        data-testid="sidebar-note-list"
      >
        {visible.map((note) => {
          const isCurrent = currentNoteId === note.id;
          const updatedAt = note.updatedAt ?? note.publishedAt ?? '';
          const statePrefix =
            isPrivate && note.publicationState ? `${STATE_LABEL[note.publicationState]} · ` : '';
          return (
            <li
              key={note.id}
              data-testid="sidebar-note-item"
              data-note-id={note.id}
              data-title={note.title}
            >
              <Link
                to={noteHref(note)}
                aria-current={isCurrent ? 'page' : undefined}
                data-testid="sidebar-note-link"
                onClick={onNavigate}
                className={`group relative block min-h-[3.125rem] rounded-md px-2.5 py-1.5 transition-colors ${
                  isCurrent
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-foreground/85 hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <span
                  // No "block" here: it would switch the two-line clamp off.
                  className="line-clamp-2 text-sm leading-snug"
                  data-testid="sidebar-note-title"
                >
                  {note.title}
                </span>
                <span
                  data-testid="sidebar-note-meta"
                  data-visibility={isCurrent ? 'selected' : 'hover-overlay'}
                  className={
                    isCurrent
                      ? 'mt-0.5 block truncate text-xs font-normal text-muted-foreground opacity-100'
                      : 'pointer-events-none absolute inset-x-0 bottom-0 truncate rounded-b-md bg-accent px-2.5 pt-0.5 pb-1.5 text-xs font-normal text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none'
                  }
                >
                  {statePrefix}
                  {note.noteType.name} · {formatNoteDate(updatedAt)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {hasMore ? (
        <button
          type="button"
          data-testid="sidebar-note-more"
          onClick={() => setPages((prev) => prev + 1)}
          className="w-full rounded-md px-2.5 py-1.5 text-left text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          Show more
        </button>
      ) : null}
    </div>
  );
}

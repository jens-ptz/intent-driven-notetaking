import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Input } from '@/components/ui/input';
import { formatNoteDate } from '@/lib/note-summary';

const PAGE_SIZE = 20;

export interface SidebarNotesPanelProps {
  selectedTags: readonly string[];
  currentNoteId: number | undefined;
  onRemoveTag: (tag: string) => void;
  onClearTags: () => void;
  onNavigate: () => void;
}

export function SidebarNotesPanel({
  selectedTags,
  currentNoteId,
  onRemoveTag,
  onClearTags,
  onNavigate,
}: SidebarNotesPanelProps): JSX.Element {
  const navigate = useNavigate();
  const hasTags = selectedTags.length > 0;
  const selectionKey = selectedTags.join(',');

  const [query, setQuery] = useState('');
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setQuery('');
    setPages(1);
  }, [selectionKey]);

  const { data, isLoading } = useQuery({
    queryKey: hasTags ? ['public-feed', 'tags', selectionKey] : ['public-feed', ''],
    queryFn: () => (hasTags ? api.publicFeed({ tags: [...selectedTags] }) : api.publicFeed()),
  });

  const sorted = useMemo(() => {
    return [...(data?.items ?? [])].sort((a, b) => {
      const timeA = Date.parse(a.updatedAt ?? a.publishedAt);
      const timeB = Date.parse(b.updatedAt ?? b.publishedAt);
      if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeB !== timeA) {
        return timeB - timeA;
      }
      return b.id - a.id;
    });
  }, [data?.items]);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!trimmedQuery) {
      return sorted;
    }
    return sorted.filter((note) => note.title.toLowerCase().includes(trimmedQuery));
  }, [sorted, trimmedQuery]);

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
    navigate(`/public/notes/${first.id}`);
    onNavigate();
  }

  return (
    <div className="space-y-3 px-3 py-4" data-testid="sidebar-panel-notes">
      {hasTags ? (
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
          {hasTags ? 'No matching notes.' : 'No published notes yet.'}
        </p>
      ) : null}

      <ul className="space-y-0.5" data-testid="sidebar-note-list">
        {visible.map((note) => {
          const isCurrent = currentNoteId === note.id;
          const updatedAt = note.updatedAt ?? note.publishedAt;
          return (
            <li
              key={note.id}
              data-testid="sidebar-note-item"
              data-note-id={note.id}
              data-title={note.title}
            >
              <Link
                to={`/public/notes/${note.id}`}
                aria-current={isCurrent ? 'page' : undefined}
                data-testid="sidebar-note-link"
                onClick={onNavigate}
                className={`block rounded-md px-2.5 py-1.5 transition-colors ${
                  isCurrent
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-foreground/85 hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <span className="block truncate text-sm" data-testid="sidebar-note-title">
                  {note.title}
                </span>
                <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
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

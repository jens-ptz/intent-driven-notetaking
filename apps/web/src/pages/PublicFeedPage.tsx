import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { NotesViewModeSwitcher, useNotesViewMode } from '@/components/NoteCardList';
import { PublicNoteList } from '@/components/PublicNoteList';
import { notesListPath, parseTagsParam } from '@/lib/note-url';
import { usePageMeta } from '@/lib/use-page-meta';

export function PublicFeedPage(): JSX.Element {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const noteType = searchParams.get('noteType') ?? '';
  const selectedTags = useMemo(() => parseTagsParam(searchParams), [searchParams]);
  const selectionKey = selectedTags.join(',');
  const [viewMode, selectViewMode] = useNotesViewMode();

  const { data: noteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });

  const canonicalPath =
    selectedTags.length === 0
      ? '/public/notes'
      : selectedTags.length === 1
        ? notesListPath('public', selectedTags)
        : notesListPath('public', [...selectedTags].sort());

  usePageMeta({
    title: selectedTags.length > 0 ? selectedTags.map((tag) => `#${tag}`).join(' + ') : undefined,
    canonicalPath,
    noindex: selectedTags.length > 1 || Boolean(noteType),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['public-feed', noteType, selectionKey],
    queryFn: () =>
      api.publicFeed(
        noteType || selectedTags.length > 0
          ? {
              ...(noteType ? { noteType } : {}),
              ...(selectedTags.length > 0 ? { tags: selectedTags } : {}),
            }
          : undefined,
      ),
  });

  function handleNoteTypeChange(nextSlug: string): void {
    const next = new URLSearchParams(searchParams);
    if (nextSlug) {
      next.set('noteType', nextSlug);
    } else {
      next.delete('noteType');
    }
    setSearchParams(next);
  }

  function removeTagFilter(tagName: string): void {
    const remaining = selectedTags.filter((tag) => tag !== tagName);
    navigate(notesListPath('public', remaining, noteType || undefined));
  }

  function clearTagFilters(): void {
    navigate(notesListPath('public', [], noteType || undefined));
  }

  return (
    <section
      data-testid="public-feed"
      data-tag={selectionKey || undefined}
      className="space-y-4"
    >
      <div
        data-testid="public-notes-toolbar"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {selectedTags.length > 0 ? (
            <div data-testid="public-notes-active-tags" className="flex flex-wrap items-center gap-2">
              <span>Filtered by tags:</span>
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  data-testid="public-notes-tag-chip"
                  data-tag={tag}
                  onClick={() => removeTagFilter(tag)}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <span>{tag}</span>
                  <span aria-hidden="true">✕</span>
                </button>
              ))}
              <button
                type="button"
                data-testid="public-notes-tag-clear"
                onClick={clearTagFilters}
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Clear
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-3">
          {noteTypes && noteTypes.items.length > 0 ? (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Type</span>
              <select
                aria-label="Filter by note type"
                data-testid="feed-note-type-filter"
                value={noteType}
                onChange={(event) => handleNoteTypeChange(event.target.value)}
                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">All types</option>
                {noteTypes.items.map((nt) => (
                  <option key={nt.id} value={nt.slug}>
                    {nt.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <NotesViewModeSwitcher
            viewMode={viewMode}
            onChange={selectViewMode}
            testId="public-notes-view-switcher"
          />
        </div>
      </div>

      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="feed-empty" className="text-sm text-muted-foreground">
          {selectedTags.length > 0
            ? 'No published note carries this tag.'
            : noteType
              ? 'No notes match the current filters.'
              : 'Nothing published yet.'}
        </p>
      ) : null}
      {data ? (
        <PublicNoteList
          notes={data.items}
          selectedTags={selectedTags}
          noteType={noteType || undefined}
          viewMode={viewMode}
          hideSwitcher
        />
      ) : null}
    </section>
  );
}

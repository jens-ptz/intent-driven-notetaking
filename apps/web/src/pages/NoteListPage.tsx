import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { NoteActionsMenu } from '@/components/NoteActionsMenu';
import { NoteCardList, NotesViewModeSwitcher, useNotesViewMode } from '@/components/NoteCardList';
import type { NoteCardListTestIds } from '@/components/NoteCardList';
import { PublicationBadge } from '@/components/PublicationBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  filterNotesByTags,
  parsePrivateSelectedTags,
  privateNotesPath,
  RECENT_PSEUDO_TAG,
  sortNotesByRecent,
} from '@/lib/tag-selection';
import { noteDetailPath, noteEditPath } from '@/lib/note-url';
import { usePageMeta } from '@/lib/use-page-meta';

const MY_NOTES_TEST_IDS: NoteCardListTestIds = {
  switcher: 'my-notes-view-switcher',
  list: 'my-notes-list',
  item: 'note-row',
  title: 'note-row-title',
  noteType: 'note-row-note-type',
  updated: 'note-row-updated',
  summary: 'note-row-summary',
  tags: 'note-row-tags',
  tag: 'note-row-tag',
};

export function NoteListPage(): JSX.Element {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const noteType = searchParams.get('noteType') ?? '';
  const selectedTags = useMemo(() => parsePrivateSelectedTags(searchParams), [searchParams]);
  const [viewMode, selectViewMode] = useNotesViewMode();
  const [actionError, setActionError] = useState<string | undefined>();

  usePageMeta({
    title:
      selectedTags.length > 0
        ? `My notes · ${selectedTags.map((tag) => `#${tag}`).join(' + ')}`
        : 'My notes',
    noindex: true,
  });

  const { data: noteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['my-notes', noteType],
    queryFn: () => api.myNotes(noteType ? { noteType } : undefined),
  });

  const visibleNotes = useMemo(() => {
    const filtered = filterNotesByTags(data?.items ?? [], selectedTags);
    return selectedTags.includes(RECENT_PSEUDO_TAG) ? sortNotesByRecent(filtered) : filtered;
  }, [data?.items, selectedTags]);

  function refreshAfterMutation(id: number, removeDetail = false): Promise<unknown> {
    if (removeDetail) {
      queryClient.removeQueries({ queryKey: ['note', id] });
    }
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
      removeDetail ? Promise.resolve() : queryClient.invalidateQueries({ queryKey: ['note', id] }),
      queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
    ]);
  }

  function handleError(caught: unknown, fallback: string): void {
    setActionError(caught instanceof Error ? caught.message : fallback);
  }

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteNote(id),
    onMutate: () => setActionError(undefined),
    onSuccess: (_res, id) => refreshAfterMutation(id, true),
    onError: (caught) => handleError(caught, 'Could not delete note'),
  });

  const requestPublication = useMutation({
    mutationFn: (id: number) => api.requestPublication(id),
    onMutate: () => setActionError(undefined),
    onSuccess: (_res, id) => refreshAfterMutation(id),
    onError: (caught) => handleError(caught, 'Could not request publication'),
  });

  const withdraw = useMutation({
    mutationFn: (id: number) => api.withdraw(id),
    onMutate: () => setActionError(undefined),
    onSuccess: (_res, id) => refreshAfterMutation(id),
    onError: (caught) => handleError(caught, 'Could not withdraw note'),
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
    navigate(privateNotesPath(remaining, noteType || undefined));
  }

  function clearTagFilters(): void {
    navigate(privateNotesPath([], noteType || undefined));
  }

  function isNoteBusy(id: number): boolean {
    return (
      (remove.isPending && remove.variables === id) ||
      (requestPublication.isPending && requestPublication.variables === id) ||
      (withdraw.isPending && withdraw.variables === id)
    );
  }

  return (
    <section data-testid="note-list" className="space-y-4">
      <div
        data-testid="my-notes-toolbar"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {selectedTags.length > 0 ? (
            <div data-testid="my-notes-active-tags" className="flex flex-wrap items-center gap-2">
              <span>Filtered by tags:</span>
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  data-testid="my-notes-tag-chip"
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
                data-testid="my-notes-tag-clear"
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
                data-testid="my-notes-type-filter"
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

          <Button type="button" onClick={() => navigate('/notes/new')} data-testid="new-note">
            New note
          </Button>

          <NotesViewModeSwitcher
            viewMode={viewMode}
            onChange={selectViewMode}
            testId={MY_NOTES_TEST_IDS.switcher}
          />
        </div>
      </div>

      {actionError ? (
        <Alert variant="destructive" data-testid="note-list-error">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <Loading /> : null}

      {data && visibleNotes.length === 0 ? (
        <p data-testid="note-list-empty" className="text-sm text-muted-foreground">
          {noteType || selectedTags.length > 0
            ? 'No notes match the current filters.'
            : 'You have no notes yet.'}
        </p>
      ) : null}

      {data ? (
        <NoteCardList
          notes={visibleNotes}
          getHref={(note) => noteDetailPath('private', note, selectedTags)}
          getTagHref={(tagName) => privateNotesPath([tagName], noteType || undefined)}
          testIds={MY_NOTES_TEST_IDS}
          viewMode={viewMode}
          hideSwitcher
          renderHeaderBadges={(note) => (
            <PublicationBadge state={note.publicationState} data-testid="note-row-state" />
          )}
          renderMetaPrefix={(note) => (
            <span data-testid="note-row-owner">
              by <span className="font-medium text-foreground">{note.ownerUserName}</span>
            </span>
          )}
          renderActions={(note) => (
            <NoteActionsMenu
              noteTitle={note.title}
              publicationState={note.publicationState}
              triggerTestId="note-row-actions"
              busy={isNoteBusy(note.id)}
              onEdit={() => navigate(noteEditPath(note, selectedTags))}
              onRequestPublication={() => requestPublication.mutate(note.id)}
              onWithdraw={() => withdraw.mutate(note.id)}
              onDelete={() => remove.mutate(note.id)}
            />
          )}
        />
      ) : null}
    </section>
  );
}

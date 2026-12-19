import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { NoteActionsMenu } from '@/components/NoteActionsMenu';
import { NoteCardList } from '@/components/NoteCardList';
import type { NoteCardListTestIds } from '@/components/NoteCardList';
import { PageHeader } from '@/components/PageHeader';
import { PublicationBadge } from '@/components/PublicationBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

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
  const [actionError, setActionError] = useState<string | undefined>();

  const { data: noteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['my-notes', noteType],
    queryFn: () => api.myNotes(noteType ? { noteType } : undefined),
  });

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

  function isNoteBusy(id: number): boolean {
    return (
      (remove.isPending && remove.variables === id) ||
      (requestPublication.isPending && requestPublication.variables === id) ||
      (withdraw.isPending && withdraw.variables === id)
    );
  }

  return (
    <section data-testid="note-list" className="space-y-6">
      <PageHeader
        title="My notes"
        action={
          <div className="flex flex-wrap items-center justify-end gap-3">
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
          </div>
        }
      />

      {actionError ? (
        <Alert variant="destructive" data-testid="note-list-error">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <Loading /> : null}

      {data && data.items.length === 0 ? (
        <p data-testid="note-list-empty" className="text-sm text-muted-foreground">
          {noteType ? 'No notes match this type.' : 'You have no notes yet.'}
        </p>
      ) : null}

      {data ? (
        <NoteCardList
          notes={data.items}
          getHref={(note) => `/notes/${note.id}`}
          testIds={MY_NOTES_TEST_IDS}
          renderHeaderBadges={(note) => (
            <PublicationBadge state={note.publicationState} data-testid="note-row-state" />
          )}
          renderActions={(note) => (
            <NoteActionsMenu
              noteTitle={note.title}
              publicationState={note.publicationState}
              triggerTestId="note-row-actions"
              busy={isNoteBusy(note.id)}
              onEdit={() => navigate(`/notes/${note.id}/edit`)}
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

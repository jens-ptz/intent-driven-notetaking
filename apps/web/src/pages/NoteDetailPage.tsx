import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { EditorialStatus, NoteView } from '@notes/shared';
import { ApiError, api } from '../api/client';
import { BackToNotesLink } from '@/components/BackToNotesLink';
import { CategoryList } from '@/components/CategoryList';
import { EditorialStatusBadge } from '@/components/EditorialStatusBadge';
import { FavoriteHeartButton } from '@/components/FavoriteHeartButton';
import { Loading } from '@/components/Loading';
import { Markdown } from '@/components/Markdown';
import { NoteActionsMenu } from '@/components/NoteActionsMenu';
import { PublicationBadge } from '@/components/PublicationBadge';
import { TagList } from '@/components/TagList';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { EDITORIAL_STATUS_LABELS, EDITORIAL_STATUSES } from '@/lib/editorial-status';
import { FEATURES } from '@/lib/features';
import { formatDuplicateTitle } from '@/lib/note-actions';
import { formatNoteDate } from '@/lib/note-summary';
import {
  formatNoteSlug,
  noteEditPath,
  notesListPath,
  parseNoteIdParam,
  parseTagsParam,
} from '@/lib/note-url';
import { privateNotesPath } from '@/lib/tag-selection';
import { usePageMeta } from '@/lib/use-page-meta';

export function NoteDetailPage(): JSX.Element {
  const { idSlug } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const selectedTags = useMemo(() => parseTagsParam(searchParams), [searchParams]);
  const noteType = searchParams.get('noteType') ?? undefined;
  const statusParam = searchParams.get('status') ?? undefined;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const noteId = parseNoteIdParam(idSlug);
  const isValidId = noteId !== undefined;
  const [actionError, setActionError] = useState<string | undefined>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['note', noteId],
    queryFn: () => api.note(noteId!),
    enabled: isValidId,
  });

  useEffect(() => {
    if (!data) {
      return;
    }
    const canonical = formatNoteSlug(data);
    if (idSlug !== canonical) {
      navigate(`/notes/${canonical}${location.search}${location.hash}`, { replace: true });
    }
  }, [data, idSlug, location.search, location.hash, navigate]);

  useEffect(() => {
    if (!data?.id) {
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ['my-notes'] });
  }, [data?.id, queryClient]);

  usePageMeta({
    title: data?.title,
    noindex: true,
  });

  function handleError(caught: unknown, fallback: string): void {
    setActionError(caught instanceof Error ? caught.message : fallback);
  }

  const duplicate = useMutation({
    mutationFn: (note: NoteView) =>
      api.createNote({
        title: formatDuplicateTitle(note.title),
        abstract: note.abstract,
        text: note.text,
        noteTypeId: note.noteType.id,
        tags: note.tags.map((tag) => tag.name),
        categoryIds: note.categories.map((category) => category.id),
      }),
    onMutate: () => setActionError(undefined),
    onSuccess: async (created) => {
      queryClient.setQueryData(['note', created.id], created);
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
      navigate(noteEditPath(created, selectedTags));
    },
    onError: (caught) => handleError(caught, 'Could not duplicate note'),
  });

  const requestPublication = useMutation({
    mutationFn: () => api.requestPublication(noteId!),
    onMutate: () => setActionError(undefined),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['note', noteId] }),
        queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
      ]);
    },
    onError: (caught) => handleError(caught, 'Could not request publication'),
  });

  const withdraw = useMutation({
    mutationFn: () => api.withdraw(noteId!),
    onMutate: () => setActionError(undefined),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['note', noteId] }),
        queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
      ]);
    },
    onError: (caught) => handleError(caught, 'Could not withdraw note'),
  });

  const remove = useMutation({
    mutationFn: () => api.deleteNote(noteId!),
    onMutate: () => setActionError(undefined),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['note', noteId] });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
      ]);
      navigate(notesListPath('private', selectedTags, noteType, statusParam));
    },
    onError: (caught) => handleError(caught, 'Could not delete note'),
  });

  const updateEditorialStatus = useMutation({
    mutationFn: (editorialStatus: EditorialStatus) =>
      api.updateNote(noteId!, { editorialStatus }),
    onMutate: () => setActionError(undefined),
    onSuccess: async (updated) => {
      queryClient.setQueryData(['note', noteId], updated);
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
    },
    onError: (caught) => handleError(caught, 'Could not update editorial status'),
  });

  if (isValidId && isLoading) {
    return <Loading />;
  }

  if (!isValidId || (isError && error instanceof ApiError && error.status === 404)) {
    return (
      <Alert role="status" data-testid="note-missing">
        <AlertDescription>That note does not exist.</AlertDescription>
      </Alert>
    );
  }

  if (isError || !data) {
    if (error instanceof ApiError && error.status === 401) {
      return <Loading />;
    }
    return (
      <Alert variant="destructive" data-testid="note-detail-error">
        <AlertDescription>
          {error instanceof Error ? error.message : 'Could not load that note.'}
        </AlertDescription>
      </Alert>
    );
  }

  const busy =
    duplicate.isPending ||
    requestPublication.isPending ||
    withdraw.isPending ||
    remove.isPending ||
    updateEditorialStatus.isPending;

  const hasFooter =
    data.tags.length > 0 ||
    Boolean(data.isFavorite) ||
    (FEATURES.categories && data.categories.length > 0);

  // Double-clicking the note opens its editor for a user who may edit it.
  // Whatever has a function of its own keeps it: links, controls, players.
  const note = data;
  const canEdit = Boolean(note.myRights?.includes('EDIT'));
  function openEditorOnDoubleClick(event: MouseEvent<HTMLElement>): void {
    if (!canEdit) {
      return;
    }
    const target = event.target as Element;
    if (
      target.closest(
        'a, button, input, textarea, select, audio, video, iframe, [role="menu"], [data-testid="note-media"]',
      )
    ) {
      return;
    }
    // The browser has just selected the word under the pointer; drop that.
    window.getSelection()?.removeAllRanges();
    navigate(noteEditPath(note, selectedTags, statusParam));
  }

  return (
    <article data-testid="owner-note" onDoubleClick={openEditorOnDoubleClick}>
      <BackToNotesLink
        universe="private"
        selectedTags={selectedTags}
        noteType={noteType}
        status={statusParam}
      />
      <Card>
        <CardHeader data-card-region="header" className="space-y-1.5 border-b pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* The title gives way first: it wraps its own text while there is room
                for both, and only below 16rem do the badges move under it. */}
            <h1
              data-testid="note-title"
              className="min-w-0 flex-1 basis-64 text-3xl font-semibold tracking-tight"
            >
              {data.title}
            </h1>
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2">
                <FavoriteHeartButton noteId={data.id} isFavorite={Boolean(data.isFavorite)} />
                {canEdit ? (
                  <select
                    aria-label="Editorial status"
                    data-testid="note-detail-editorial-status"
                    value={data.editorialStatus}
                    disabled={updateEditorialStatus.isPending}
                    onChange={(event) =>
                      updateEditorialStatus.mutate(event.target.value as EditorialStatus)
                    }
                    className="h-8 rounded-md border border-input bg-background px-2.5 text-sm font-medium text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {EDITORIAL_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {EDITORIAL_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <EditorialStatusBadge
                    status={data.editorialStatus}
                    data-testid="note-detail-editorial-status"
                  />
                )}
              </div>
              <div className="inline-flex flex-wrap items-center gap-2">
                <PublicationBadge state={data.publicationState} data-testid="note-state" />
                <Badge variant="outline" data-testid="note-type" className="shrink-0">
                  {data.noteType.name}
                </Badge>
                {/* Last in the group, so it is always right of the badges. */}
                <NoteActionsMenu
                  noteTitle={data.title}
                  publicationState={data.publicationState}
                  triggerTestId="note-detail-actions"
                  busy={busy}
                  onEdit={() => navigate(noteEditPath(data, selectedTags, statusParam))}
                  onDuplicate={() => duplicate.mutate(data)}
                  onRequestPublication={() => requestPublication.mutate()}
                  onWithdraw={() => withdraw.mutate()}
                  onDelete={() => remove.mutate()}
                />
              </div>
            </div>
          </div>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span data-testid="note-owner">
              by <span className="font-medium text-foreground">{data.ownerUserName}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Updated{' '}
              <time dateTime={data.updatedAt} data-testid="note-updated">
                {formatNoteDate(data.updatedAt)}
              </time>
            </span>
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {actionError ? (
            <Alert variant="destructive" data-testid="note-detail-error">
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          ) : null}

          {data.rejectionReason ? (
            <Alert role="status" data-testid="rejection-reason">
              <AlertDescription>
                An administrator rejected this note: {data.rejectionReason}
              </AlertDescription>
            </Alert>
          ) : null}

          {data.abstract && data.abstract.trim().length > 0 ? (
            <div
              data-testid="note-abstract"
              className="rounded-r-md border-l-2 border-primary/50 bg-background/70 py-2.5 pr-4 pl-4 text-base text-muted-foreground [&_p]:m-0"
            >
              <Markdown>{data.abstract}</Markdown>
            </div>
          ) : null}

          <Markdown>{data.text}</Markdown>
        </CardContent>

        {/* Only when there is something to show: the actions moved to the header. */}
        {hasFooter ? (
          <CardFooter data-card-region="footer" className="border-t pt-5">
            <div className="flex min-w-0 flex-col items-start gap-3">
              {FEATURES.categories && data.categories.length > 0 ? (
                <CategoryList
                  categories={data.categories}
                  data-testid="note-categories"
                  itemTestId="note-category"
                  linked
                />
              ) : null}
              {data.isFavorite || data.tags.length > 0 ? (
                <TagList
                  tags={data.tags}
                  isFavorite={Boolean(data.isFavorite)}
                  data-testid="note-tags"
                  itemTestId="note-tag"
                  getTagHref={(tagName) => privateNotesPath([tagName])}
                  linked
                />
              ) : null}
            </div>
          </CardFooter>
        ) : null}
      </Card>
    </article>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import type { EditorialStatus, NoteView } from '@notes/shared';
import { api } from '../api/client';
import { Markdown } from '../components/Markdown';
import { CategoryDropdownPicker } from '@/components/CategoryDropdownPicker';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MarkdownEditor } from '@/components/editor/MarkdownEditor';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PublicationBadge } from '@/components/PublicationBadge';
import { TagTypeaheadInput } from '@/components/TagTypeaheadInput';
import { groupCategories } from '@/lib/category-groups';
import { EDITORIAL_STATUS_LABELS, EDITORIAL_STATUSES } from '@/lib/editorial-status';
import { FEATURES } from '@/lib/features';
import {
  formatNoteSlug,
  noteDetailPath,
  noteEditPath,
  notesListPath,
  parseNoteIdParam,
  parseTagsParam,
} from '@/lib/note-url';
import { TITLE_MAX_LENGTH } from '@/lib/note-actions';
import { embeddedYouTubeIds, fillEmptyYouTubeLabels } from '@/lib/note-media';
import { composeTemplate } from '@/lib/note-template';
import { usePageMeta } from '@/lib/use-page-meta';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

// Mirrored locally so Vite/Rollup never imports runtime CommonJS from @notes/shared.
const ABSTRACT_MAX_LENGTH = 300;

type EditorTab = 'edit' | 'preview';

function normalizeTagList(tags: readonly string[]): string[] {
  return [
    ...new Set(
      tags
        .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, '-'))
        .filter((tag) => tag.length > 0),
    ),
  ].sort();
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function sameNumberSet(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((value, index) => value === sb[index]);
}

interface EditorSnapshot {
  title: string;
  abstract: string;
  text: string;
  tags: string[];
  categoryIds: number[];
  noteTypeId: number | undefined;
  editorialStatus: EditorialStatus;
}

function snapshotFromNote(note: NoteView): EditorSnapshot {
  return {
    title: note.title,
    abstract: note.abstract ?? '',
    text: note.text,
    tags: note.tags.map((tag) => tag.name),
    categoryIds: note.categories.map((category) => category.id),
    noteTypeId: note.noteType.id,
    editorialStatus: note.editorialStatus,
  };
}

export function NoteEditorPage(): JSX.Element {
  const { idSlug } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const selectedTags = useMemo(() => parseTagsParam(searchParams), [searchParams]);
  const isNew = idSlug === undefined;
  const noteId = isNew ? undefined : parseNoteIdParam(idSlug);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Set just before the editor navigates on its own behalf; see the guard below.
  const allowNavigationRef = useRef(false);
  // Set while a save was started by "Save and view".
  const viewAfterSaveRef = useRef(false);
  const [confirmingView, setConfirmingView] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const { data } = useQuery({
    queryKey: ['note', noteId],
    queryFn: () => api.note(noteId!),
    enabled: !isNew && noteId !== undefined,
  });

  useEffect(() => {
    if (isNew || !data) {
      return;
    }
    const canonical = formatNoteSlug(data);
    if (idSlug !== canonical) {
      allowNavigationRef.current = true;
      navigate(`/notes/${canonical}/edit${location.search}${location.hash}`, { replace: true });
    }
  }, [isNew, data, idSlug, location.search, location.hash, navigate]);

  usePageMeta({
    title: isNew ? 'New note' : data ? `Edit ${data.title}` : 'Edit note',
    noindex: true,
  });
  const { data: allCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
    enabled: FEATURES.categories,
  });
  const { data: allNoteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });
  const groupedCategories = useMemo(
    () => groupCategories(allCategories?.items ?? []),
    [allCategories?.items],
  );

  const defaultNoteTypeId = useMemo(() => {
    const items = allNoteTypes?.items ?? [];
    if (items.length === 0) return undefined;
    return (items.find((nt) => nt.slug === 'standard') ?? items[0])?.id;
  }, [allNoteTypes?.items]);

  const [title, setTitle] = useState('');
  const [abstract, setAbstract] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [pendingTag, setPendingTag] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [selectedNoteTypeId, setSelectedNoteTypeId] = useState<number | undefined>(undefined);
  const [editorialStatus, setEditorialStatus] = useState<EditorialStatus>('DRAFT');
  const [activeTab, setActiveTab] = useState<EditorTab>('edit');

  // Note Templates of the chosen type, offered only while the note is new:
  // the type is fixed after the first save.
  const { data: noteTemplates } = useQuery({
    queryKey: ['note-templates', selectedNoteTypeId],
    queryFn: () => api.noteTemplates(selectedNoteTypeId!),
    enabled: isNew && selectedNoteTypeId !== undefined,
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | undefined>(undefined);
  // What the author had before the last template was written, and exactly what
  // that template produced. While the body still equals the latter she has not
  // touched it, so switching templates starts again from her own text instead
  // of wrapping one template inside the next.
  const templateOwnTextRef = useRef('');
  const templateAppliedTextRef = useRef<string | null>(null);

  function authorOwnText(): string {
    return templateAppliedTextRef.current !== null && text === templateAppliedTextRef.current
      ? templateOwnTextRef.current
      : text;
  }

  function pickTemplate(templateId: number | undefined): void {
    const ownText = authorOwnText();
    const template = noteTemplates?.items.find((item) => item.id === templateId);
    if (!template) {
      setText(ownText);
      templateAppliedTextRef.current = null;
      setSelectedTemplateId(undefined);
      return;
    }
    const composed = composeTemplate(template.body, ownText);
    setText(composed);
    templateOwnTextRef.current = ownText;
    templateAppliedTextRef.current = composed;
    setSelectedTemplateId(template.id);
  }

  // YouTube videos in the text: the platform fetches each one's title and
  // thumbnail once, and an empty label is filled with the title. Asked after a
  // pause in typing and once per video for this editor, so a title the author
  // deletes again is not written back.
  const askedVideoIdsRef = useRef(new Set<string>());
  const caretAfterFillRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    const origin = window.location.origin;
    const fresh = embeddedYouTubeIds(text, origin).filter((id) => !askedVideoIdsRef.current.has(id));
    if (fresh.length === 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      for (const id of fresh) {
        askedVideoIdsRef.current.add(id);
        void api.ensureVideoPreview(id).then((preview) => {
          if (!preview || preview.title === '') {
            return;
          }
          setText((current) => {
            const filled = fillEmptyYouTubeLabels(current, id, preview.title, origin);
            if (filled.insertions.length === 0) {
              return current;
            }
            // Text a template wrote and nobody touched is still untouched.
            if (templateAppliedTextRef.current === current) {
              templateAppliedTextRef.current = filled.text;
            }
            // Keep the caret where the author left it when in textarea source mode.
            const area = document.getElementById('editor-text');
            if (area instanceof HTMLTextAreaElement && document.activeElement === area) {
              const shift = (position: number): number =>
                position +
                filled.insertions
                  .filter((insertion) => insertion.at <= position)
                  .reduce((sum, insertion) => sum + insertion.length, 0);
              caretAfterFillRef.current = {
                start: shift(area.selectionStart),
                end: shift(area.selectionEnd),
              };
            }
            return filled.text;
          });
        });
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const caret = caretAfterFillRef.current;
    if (!caret) {
      return;
    }
    caretAfterFillRef.current = null;
    const area = document.getElementById('editor-text');
    if (area instanceof HTMLTextAreaElement) {
      area.setSelectionRange(caret.start, caret.end);
    }
  }, [text]);

  // Another note type has other templates: drop the current one first.
  function chooseNoteType(noteTypeId: number): void {
    pickTemplate(undefined);
    setSelectedNoteTypeId(noteTypeId);
  }
  const [error, setError] = useState<string | undefined>();
  // Refs sit on plain wrapper elements: the shared Button does not forward refs.
  const backWrapRef = useRef<HTMLDivElement>(null);

  function focusBackButton(): void {
    backWrapRef.current?.querySelector('button')?.focus();
  }


  useEffect(() => {
    if (isNew && selectedNoteTypeId === undefined && defaultNoteTypeId !== undefined) {
      setSelectedNoteTypeId(defaultNoteTypeId);
    }
  }, [isNew, selectedNoteTypeId, defaultNoteTypeId]);

  useEffect(() => {
    if (data) {
      setTitle(data.title);
      setAbstract(data.abstract ?? '');
      setText(data.text);
      setTags(data.tags.map((tag) => tag.name));
      setPendingTag('');
      setSelectedCategoryIds(data.categories.map((category) => category.id));
      setSelectedNoteTypeId(data.noteType.id);
      setEditorialStatus(data.editorialStatus);
    }
  }, [data]);

  const savedSnapshot = useMemo<EditorSnapshot>(() => {
    if (!isNew && data) {
      return snapshotFromNote(data);
    }
    return {
      title: '',
      abstract: '',
      text: '',
      tags: [],
      categoryIds: [],
      noteTypeId: defaultNoteTypeId,
      editorialStatus: 'DRAFT',
    };
  }, [isNew, data, defaultNoteTypeId]);

  const isDirty = useMemo(() => {
    if (title !== savedSnapshot.title) return true;
    if (abstract !== savedSnapshot.abstract) return true;
    if (text !== savedSnapshot.text) return true;
    if (pendingTag.trim().length > 0) return true;
    if (!sameStringArray(normalizeTagList(tags), normalizeTagList(savedSnapshot.tags))) return true;
    if (!sameNumberSet(selectedCategoryIds, savedSnapshot.categoryIds)) return true;
    if (isNew && selectedNoteTypeId !== savedSnapshot.noteTypeId) return true;
    if (editorialStatus !== savedSnapshot.editorialStatus) return true;
    return false;
  }, [
    title,
    abstract,
    text,
    tags,
    pendingTag,
    selectedCategoryIds,
    selectedNoteTypeId,
    editorialStatus,
    isNew,
    savedSnapshot,
  ]);

  // Hold every navigation away from unsaved changes, whatever triggered it:
  // links, the header, the sidebar, programmatic navigation, and the browser's
  // back and forward buttons. Changing only the query (tag selection) stays on
  // this note and is let through.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !allowNavigationRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  const confirmingDiscard = blocker.state === 'blocked';

  function keepEditing(): void {
    blocker.reset?.();
    focusBackButton();
  }

  function discardAndLeave(): void {
    blocker.proceed?.();
  }

  // The editor's own redirects (after saving, or to the canonical slug) are
  // issued while the previous render's "dirty" is still in view; the flag lets
  // them through and is dropped once the location has moved.
  useEffect(() => {
    allowNavigationRef.current = false;
  }, [location.pathname]);

  // Reloading or closing the tab is outside the router: ask the browser for
  // its own confirmation while there is something to lose.
  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent): void {
      event.preventDefault();
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);


  function toggleCategory(categoryId: number): void {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId) ? prev.filter((item) => item !== categoryId) : [...prev, categoryId],
    );
  }

  function effectiveTagsForSave(): string[] {
    const trimmedPending = pendingTag.trim().replace(/,+$/, '').trim();
    if (!trimmedPending) return tags;
    return [...tags, trimmedPending];
  }

  const save = useMutation({
    mutationFn: async () => {
      const nextTags = effectiveTagsForSave();
      const nextAbstract = abstract.trim() === '' ? null : abstract;
      if (isNew) {
        return api.createNote({
          title,
          abstract: nextAbstract,
          text,
          noteTypeId: selectedNoteTypeId,
          editorialStatus,
          tags: nextTags,
          ...(FEATURES.categories ? { categoryIds: selectedCategoryIds } : {}),
        });
      }
      return api.updateNote(noteId!, {
        title,
        abstract: nextAbstract,
        text,
        editorialStatus,
        tags: nextTags,
        // Omit categoryIds while Categories are hidden so existing links are preserved.
        ...(FEATURES.categories ? { categoryIds: selectedCategoryIds } : {}),
      });
    },
    onSuccess: async (saved) => {
      setError(undefined);
      setTitle(saved.title);
      setAbstract(saved.abstract ?? '');
      setText(saved.text);
      setEditorialStatus(saved.editorialStatus);
      setTags(saved.tags.map((tag) => tag.name));
      setPendingTag('');
      setSelectedCategoryIds(saved.categories.map((category) => category.id));
      queryClient.setQueryData(['note', saved.id], saved);
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
      if (viewAfterSaveRef.current) {
        // "Save and view": straight to the display page, also for a note this
        // save created, instead of to its editor.
        viewAfterSaveRef.current = false;
        allowNavigationRef.current = true;
        navigate(noteDetailPath('private', saved, selectedTags));
        return;
      }
      if (isNew || idSlug !== formatNoteSlug(saved)) {
        allowNavigationRef.current = true;
        navigate(noteEditPath(saved, selectedTags), { replace: true });
      }
    },
    onError: (caught: unknown) => {
      viewAfterSaveRef.current = false;
      setError(caught instanceof Error ? caught.message : 'Could not save');
    },
  });

  // Deleting from the editor: the same deletion as from the note page. The
  // leave guard is told to stand aside, since the question was already asked.
  const remove = useMutation({
    mutationFn: () => api.deleteNote(noteId!),
    onSuccess: async () => {
      allowNavigationRef.current = true;
      queryClient.removeQueries({ queryKey: ['note', noteId] });
      await queryClient.invalidateQueries();
      navigate(notesListPath('private', selectedTags));
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not delete the note'),
  });

  const requestPublication = useMutation({
    mutationFn: () => api.requestPublication(noteId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['note', noteId] });
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
    },
    // A refusal explains itself, e.g. by naming the pictures that carry a location.
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not request publication'),
  });

  if (!isNew && !data) {
    return <Loading />;
  }

  // A saved note leads back to its display page; one not saved yet has none.
  const backTarget =
    isNew || !data
      ? notesListPath('private', selectedTags)
      : noteDetailPath('private', data, selectedTags);

  // The guard below holds this like any other exit when there are unsaved changes.
  function goBack(): void {
    navigate(backTarget);
  }

  const charsLeft = ABSTRACT_MAX_LENGTH - abstract.length;
  const canSave = isDirty && !save.isPending && (!isNew || title.trim().length > 0);
  // Viewing shows the saved note: with unsaved changes it must be savable.
  const canView = isDirty ? canSave : !isNew;
  const canDelete = !isNew && Boolean(data?.myRights?.includes('DELETE'));

  function view(): void {
    if (isDirty) {
      setConfirmingView(true);
    } else if (data) {
      navigate(noteDetailPath('private', data, selectedTags));
    }
  }

  function saveAndView(): void {
    setConfirmingView(false);
    viewAfterSaveRef.current = true;
    save.mutate();
  }


  return (
    <section data-testid="note-editor" data-dirty={isDirty ? 'true' : 'false'} className="space-y-6">
      <div ref={backWrapRef} className="mb-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="editor-back"
          onClick={goBack}
          className="-ml-2.5 text-muted-foreground"
        >
          <span aria-hidden="true">←</span>
          {isNew ? 'Back to notes' : 'Back to note'}
        </Button>
      </div>

      {confirmingDiscard ? (
        <ConfirmDialog
          testId="editor-discard"
          title="Discard changes?"
          description="Your unsaved changes to this note will be lost."
          cancelLabel="Keep editing"
          confirmLabel="Discard changes"
          destructive
          onCancel={keepEditing}
          onConfirm={discardAndLeave}
        />
      ) : null}
      {confirmingView ? (
        <ConfirmDialog
          testId="editor-view"
          title="Save changes?"
          description="The note is shown as it was last saved. Save your changes to see them."
          cancelLabel="Keep editing"
          confirmLabel="Save and view"
          onCancel={() => setConfirmingView(false)}
          onConfirm={saveAndView}
        />
      ) : null}
      {confirmingDelete && data ? (
        <ConfirmDialog
          testId="editor-delete"
          title={`Delete "${data.title}"?`}
          description={
            isDirty
              ? 'The note will be deleted, and your unsaved changes will be lost with it.'
              : 'The note will be deleted.'
          }
          cancelLabel="Keep note"
          confirmLabel="Delete note"
          destructive
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            remove.mutate();
          }}
        />
      ) : null}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {isNew ? 'New note' : 'Edit note'}
            </h1>
            {!isNew || isDirty ? (
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {!isNew ? (
                  <span>
                    This note is{' '}
                    <PublicationBadge state={data!.publicationState} data-testid="editor-state" />.
                  </span>
                ) : null}
                {isDirty ? (
                  <Badge
                    variant="outline"
                    data-testid="editor-dirty-indicator"
                    className="border-amber-500/60 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    Unsaved changes
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </div>
          {isNew ? (
            <p className="text-sm text-muted-foreground">
              Choose a note type and write your note. Once saved, the note type is fixed.
            </p>
          ) : null}
        </div>

        <div
          data-testid="editor-top-actions"
          className="flex flex-wrap items-center gap-2"
        >
          <Button
            type="button"
            data-testid="editor-top-save"
            disabled={!canSave}
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Saving...' : 'Save'}
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="editor-top-view"
            disabled={!canView}
            onClick={view}
          >
            View
          </Button>
          {!isNew && data?.publicationState === 'PRIVATE' ? (
            <Button
              type="button"
              variant="outline"
              data-testid="editor-top-request-publication"
              onClick={() => {
                setError(undefined);
                requestPublication.mutate();
              }}
            >
              Request publication
            </Button>
          ) : null}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid="editor-top-cancel"
              onClick={goBack}
            >
              Cancel
            </Button>
            {canDelete ? (
              <Button
                type="button"
                variant="destructive"
                data-testid="editor-top-delete"
                disabled={remove.isPending}
                onClick={() => {
                  setError(undefined);
                  setConfirmingDelete(true);
                }}
              >
                Delete
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* The design's mitigation for ADR-0005: warn before an edit knocks a
          published note out of the feed. */}
      {!isNew && data?.publicationState === 'PUBLISHED' ? (
        <Alert role="status" data-testid="republish-warning">
          <AlertDescription>
            Saving a change to a published note takes it off the public feed until an administrator
            approves it again.
          </AlertDescription>
        </Alert>
      ) : null}

      {!isNew && data?.rejectionReason ? (
        <Alert role="status" data-testid="rejection-reason">
          <AlertDescription>
            An administrator rejected this note: {data.rejectionReason}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="overflow-visible">
        <CardContent className="grid gap-5 overflow-visible">
          {/* Row 1: Title */}
          <FormField label="Title" htmlFor="editor-title">
            <Input
              id="editor-title"
              data-testid="editor-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              // Stops at the limit while typing, so saving is not what refuses it.
              maxLength={TITLE_MAX_LENGTH}
              placeholder="Note title"
            />
          </FormField>

          {/* Row 2: Note type, Template (when creating), and Editorial status horizontally */}
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
            {isNew ? (
              <div className="min-w-44 flex-1">
                <FormField label="Note type" htmlFor="editor-note-type-select">
                  <select
                    id="editor-note-type-select"
                    data-testid="editor-note-type-select"
                    value={selectedNoteTypeId ?? ''}
                    onChange={(event) => chooseNoteType(Number(event.target.value))}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {allNoteTypes?.items.map((nt) => (
                      <option key={nt.id} value={nt.id}>
                        {nt.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            ) : (
              <div className="grid shrink-0 gap-2">
                <p className="text-sm leading-none font-medium">Note type</p>
                <div className="flex h-9 items-center">
                  <Badge variant="secondary" data-testid="editor-note-type-fixed">
                    {data!.noteType.name}
                  </Badge>
                </div>
              </div>
            )}

            {isNew && noteTemplates && noteTemplates.items.length > 0 ? (
              <div className="min-w-44 flex-1">
                <FormField label="Template" htmlFor="editor-template-select">
                  <select
                    id="editor-template-select"
                    data-testid="editor-template-select"
                    value={selectedTemplateId ?? ''}
                    onChange={(event) =>
                      pickTemplate(event.target.value === '' ? undefined : Number(event.target.value))
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="">No template</option>
                    {noteTemplates.items.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            ) : null}

            <div className={isNew ? 'min-w-44 flex-1' : 'min-w-44 max-w-60 flex-1'}>
              <FormField label="Editorial status" htmlFor="note-editorial-status">
                <select
                  id="note-editorial-status"
                  data-testid="note-editorial-status"
                  value={editorialStatus}
                  onChange={(event) => setEditorialStatus(event.target.value as EditorialStatus)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {EDITORIAL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {EDITORIAL_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </div>

          {/* Row 2: Optional Abstract (markdown, max 300 chars) with remaining counter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="editor-abstract" className="text-sm font-medium">
                Abstract (optional, markdown)
              </label>
              <span
                data-testid="editor-abstract-counter"
                className={`text-xs tabular-nums ${
                  charsLeft <= 15 ? 'font-medium text-amber-700 dark:text-amber-400' : 'text-muted-foreground'
                }`}
              >
                {charsLeft} left
              </span>
            </div>
            <Textarea
              id="editor-abstract"
              data-testid="editor-abstract"
              rows={2}
              maxLength={ABSTRACT_MAX_LENGTH}
              value={abstract}
              onChange={(event) => setAbstract(event.target.value)}
              placeholder="Concise summary (up to 300 characters)..."
            />
          </div>

          {/* Row 3: Categories dropdown (when enabled) + Tags chip list with type-ahead */}
          <div className={FEATURES.categories ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4'}>
            {FEATURES.categories ? (
              <CategoryDropdownPicker
                groupedCategories={groupedCategories}
                selectedIds={selectedCategoryIds}
                onToggle={toggleCategory}
              />
            ) : null}
            <TagTypeaheadInput
              tags={tags}
              onChange={setTags}
              onPendingChange={setPendingTag}
            />
          </div>

          {/* Row 4: Edit / Preview Tabs */}
          <div className="space-y-2">
            <div
              role="tablist"
              aria-label="Note editor view"
              className="flex gap-1 border-b"
              data-testid="editor-tabs"
            >
              {(
                [
                  ['edit', 'Edit'],
                  ['preview', 'Preview'],
                ] as const
              ).map(([tabId, label]) => {
                const selected = activeTab === tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    id={`editor-tab-${tabId}`}
                    aria-selected={selected}
                    aria-controls={`editor-panel-${tabId}`}
                    data-testid={`editor-tab-${tabId}`}
                    onClick={() => setActiveTab(tabId)}
                    className={`-mb-px rounded-t-md border px-4 py-2 text-sm font-medium transition-colors ${
                      selected
                        ? 'border-border border-b-card bg-card text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {activeTab === 'edit' ? (
              <div id="editor-panel-edit" role="tabpanel" aria-labelledby="editor-tab-edit">
                <MarkdownEditor
                  id="editor-text"
                  ariaLabel="Body (markdown)"
                  testId="editor-text"
                  value={text}
                  onChange={setText}
                  placeholder="Write your note in markdown (type / for blocks)..."
                />
              </div>
            ) : (
              <div
                id="editor-panel-preview"
                role="tabpanel"
                aria-labelledby="editor-tab-preview"
                data-testid="editor-preview"
                className="min-h-64 space-y-4 rounded-md border bg-background/50 p-4"
              >
                {abstract.trim().length > 0 ? (
                  <div
                    data-testid="editor-preview-abstract"
                    className="border-l-2 border-primary/40 pl-3 text-sm text-muted-foreground"
                  >
                    <Markdown>{abstract}</Markdown>
                  </div>
                ) : null}
                {text.trim().length > 0 ? (
                  <Markdown>{text}</Markdown>
                ) : abstract.trim().length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
                ) : null}
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            data-testid="editor-save"
            disabled={!canSave}
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Saving...' : 'Save'}
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="editor-view"
            disabled={!canView}
            onClick={view}
          >
            View
          </Button>
          {!isNew && data?.publicationState === 'PRIVATE' ? (
            <Button
              type="button"
              variant="outline"
              data-testid="editor-request-publication"
              onClick={() => {
                setError(undefined);
                requestPublication.mutate();
              }}
            >
              Request publication
            </Button>
          ) : null}
          {isDirty ? (
            <span className="text-xs text-muted-foreground">You have unsaved changes</span>
          ) : null}
          {/* The two that lose something sit apart from the two that keep it. */}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" data-testid="editor-cancel" onClick={goBack}>
              Cancel
            </Button>
            {canDelete ? (
              <Button
                type="button"
                variant="destructive"
                data-testid="editor-delete"
                disabled={remove.isPending}
                onClick={() => {
                  setError(undefined);
                  setConfirmingDelete(true);
                }}
              >
                Delete
              </Button>
            ) : null}
          </div>
        </CardFooter>
      </Card>

      {error ? (
        <Alert variant="destructive" data-testid="editor-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}

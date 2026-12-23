import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import type { NoteView } from '@notes/shared';
import { api } from '../api/client';
import { Markdown } from '../components/Markdown';
import { CategoryDropdownPicker } from '@/components/CategoryDropdownPicker';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicationBadge } from '@/components/PublicationBadge';
import { TagTypeaheadInput } from '@/components/TagTypeaheadInput';
import { groupCategories } from '@/lib/category-groups';
import { FEATURES } from '@/lib/features';
import {
  formatNoteSlug,
  noteDetailPath,
  noteEditPath,
  notesListPath,
  parseNoteIdParam,
  parseTagsParam,
} from '@/lib/note-url';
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
const ABSTRACT_MAX_LENGTH = 140;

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
}

function snapshotFromNote(note: NoteView): EditorSnapshot {
  return {
    title: note.title,
    abstract: note.abstract ?? '',
    text: note.text,
    tags: note.tags.map((tag) => tag.name),
    categoryIds: note.categories.map((category) => category.id),
    noteTypeId: note.noteType.id,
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
            // Keep the caret where the author left it, not at the end.
            const area = document.getElementById('editor-text') as HTMLTextAreaElement | null;
            if (area && document.activeElement === area) {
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
    const area = document.getElementById('editor-text') as HTMLTextAreaElement | null;
    area?.setSelectionRange(caret.start, caret.end);
  }, [text]);

  // Another note type has other templates: drop the current one first.
  function chooseNoteType(noteTypeId: number): void {
    pickTemplate(undefined);
    setSelectedNoteTypeId(noteTypeId);
  }
  const [error, setError] = useState<string | undefined>();
  // Refs sit on plain wrapper elements: the shared Button does not forward refs.
  const backWrapRef = useRef<HTMLDivElement>(null);
  const discardDialogRef = useRef<HTMLDivElement>(null);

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
    return false;
  }, [
    title,
    abstract,
    text,
    tags,
    pendingTag,
    selectedCategoryIds,
    selectedNoteTypeId,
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
  const keepEditingRef = useRef(keepEditing);
  keepEditingRef.current = keepEditing;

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

  // While the discard prompt is open: focus starts on the safe choice, Escape
  // keeps editing, and Tab stays within the prompt's two buttons.
  useEffect(() => {
    if (!confirmingDiscard) return;
    const buttons = Array.from(discardDialogRef.current?.querySelectorAll('button') ?? []);
    buttons[0]?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        keepEditingRef.current();
      } else if (event.key === 'Tab' && buttons.length > 0) {
        event.preventDefault();
        const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const step = event.shiftKey ? -1 : 1;
        buttons[(current + step + buttons.length) % buttons.length]?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [confirmingDiscard]);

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
          tags: nextTags,
          ...(FEATURES.categories ? { categoryIds: selectedCategoryIds } : {}),
        });
      }
      return api.updateNote(noteId!, {
        title,
        abstract: nextAbstract,
        text,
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
      setTags(saved.tags.map((tag) => tag.name));
      setPendingTag('');
      setSelectedCategoryIds(saved.categories.map((category) => category.id));
      queryClient.setQueryData(['note', saved.id], saved);
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
      if (isNew || idSlug !== formatNoteSlug(saved)) {
        allowNavigationRef.current = true;
        navigate(noteEditPath(saved, selectedTags), { replace: true });
      }
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not save'),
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

      {/* Portalled to the body so the backdrop also covers the header and sidebar. */}
      {confirmingDiscard
        ? createPortal(
            <div
              data-testid="editor-discard-backdrop"
              onClick={keepEditing}
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
            >
              <div
                ref={discardDialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="editor-discard-title"
                aria-describedby="editor-discard-description"
                data-testid="editor-discard-dialog"
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-sm rounded-lg border bg-popover p-5 text-popover-foreground shadow-lg"
              >
                <h2 id="editor-discard-title" className="text-base font-semibold">
                  Discard changes?
                </h2>
                <p id="editor-discard-description" className="mt-1.5 text-sm text-muted-foreground">
                  Your unsaved changes to this note will be lost.
                </p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    data-testid="editor-discard-cancel"
                    onClick={keepEditing}
                  >
                    Keep editing
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    data-testid="editor-discard-confirm"
                    onClick={discardAndLeave}
                  >
                    Discard changes
                  </Button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      <PageHeader
        title={isNew ? 'New note' : 'Edit note'}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {isNew ? (
              <span>Choose a note type and write your note. Once saved, the note type is fixed.</span>
            ) : (
              <span>
                This note is{' '}
                <PublicationBadge state={data!.publicationState} data-testid="editor-state" />.
              </span>
            )}
            {isDirty ? (
              <Badge
                variant="outline"
                data-testid="editor-dirty-indicator"
                className="border-amber-500/60 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
              >
                Unsaved changes
              </Badge>
            ) : null}
          </span>
        }
      />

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
          {/* Row 1: Title + Note Type */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormField label="Title" htmlFor="editor-title">
                <Input
                  id="editor-title"
                  data-testid="editor-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Note title"
                />
              </FormField>
            </div>
            <div>
              {isNew ? (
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
              ) : null}
              {isNew && noteTemplates && noteTemplates.items.length > 0 ? (
                <div className="mt-4">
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
              {isNew ? null : (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Note type</p>
                  <div className="flex h-9 items-center">
                    <Badge variant="secondary" data-testid="editor-note-type-fixed">
                      {data!.noteType.name}
                    </Badge>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Optional Abstract (markdown, max 140 chars) with remaining counter */}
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
              placeholder="Concise summary (up to 140 characters)..."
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
                <Textarea
                  id="editor-text"
                  aria-label="Body (markdown)"
                  data-testid="editor-text"
                  rows={12}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Write your note in markdown..."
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
            <span className="ml-auto text-xs text-muted-foreground">You have unsaved changes</span>
          ) : null}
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

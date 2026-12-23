import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { NoteTypeView, TagView } from '@notes/shared';
import { Markdown } from '@/components/Markdown';
import { TagList } from '@/components/TagList';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { shouldNavigateOnCardClick } from '@/lib/note-actions';
import { formatNoteDate, SUMMARY_MAX_LENGTH, toPlainTextSnippet } from '@/lib/note-summary';

export type NotesViewMode = 'list' | 'cards';

const VIEW_MODE_STORAGE_KEY = 'public-notes-view';

function readStoredViewMode(): NotesViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'cards' ? 'cards' : 'list';
  } catch {
    return 'list';
  }
}

export function useNotesViewMode(): [NotesViewMode, (next: NotesViewMode) => void] {
  const [viewMode, setViewMode] = useState<NotesViewMode>(readStoredViewMode);

  function selectViewMode(next: NotesViewMode): void {
    setViewMode(next);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
    } catch {
      // Storage blocked: preference still applies for this render.
    }
  }

  return [viewMode, selectViewMode];
}

export function NotesViewModeSwitcher({
  viewMode,
  onChange,
  testId,
}: {
  viewMode: NotesViewMode;
  onChange: (next: NotesViewMode) => void;
  testId: string;
}): JSX.Element {
  return (
    <div
      role="group"
      aria-label="Notes layout"
      data-testid={testId}
      className="inline-flex h-9 items-center rounded-md border bg-card p-0.5 shadow-xs"
    >
      <Button
        type="button"
        size="sm"
        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
        aria-pressed={viewMode === 'list'}
        data-testid="view-mode-list"
        onClick={() => onChange('list')}
        className="h-7 gap-1.5 px-2.5 text-xs"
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
        List
      </Button>
      <Button
        type="button"
        size="sm"
        variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
        aria-pressed={viewMode === 'cards'}
        data-testid="view-mode-cards"
        onClick={() => onChange('cards')}
        className="h-7 gap-1.5 px-2.5 text-xs"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.6]"
        >
          <rect x="2.2" y="2.2" width="4.8" height="4.8" rx="1" />
          <rect x="9" y="2.2" width="4.8" height="4.8" rx="1" />
          <rect x="2.2" y="9" width="4.8" height="4.8" rx="1" />
          <rect x="9" y="9" width="4.8" height="4.8" rx="1" />
        </svg>
        Cards
      </Button>
    </div>
  );
}

export interface NoteCardItem {
  id: number;
  title: string;
  abstract: string | null;
  text: string;
  noteType: NoteTypeView;
  tags: TagView[];
  updatedAt: string;
  publishedAt?: string;
}

export interface NoteCardListTestIds {
  switcher: string;
  list: string;
  item: string;
  title: string;
  noteType: string;
  updated: string;
  summary: string;
  tags: string;
  tag: string;
}

export interface NoteCardListProps<T extends NoteCardItem> {
  notes: T[];
  getHref: (note: T) => string;
  getTagHref?: (tagName: string) => string;
  testIds: NoteCardListTestIds;
  viewMode?: NotesViewMode;
  hideSwitcher?: boolean;
  renderHeaderBadges?: (note: T) => ReactNode;
  renderMetaPrefix?: (note: T) => ReactNode;
  renderActions?: (note: T) => ReactNode;
}

/**
 * Shared list/card grid for both public note listings and My notes.
 * Persists the List / Cards toggle in localStorage and makes each whole card
 * clickable while preserving inner links, buttons, menus, and text selection.
 */
export function NoteCardList<T extends NoteCardItem>({
  notes,
  getHref,
  getTagHref,
  testIds,
  viewMode: controlledViewMode,
  hideSwitcher = false,
  renderHeaderBadges,
  renderMetaPrefix,
  renderActions,
}: NoteCardListProps<T>): JSX.Element {
  const navigate = useNavigate();
  const [internalViewMode, selectViewMode] = useNotesViewMode();
  const viewMode = controlledViewMode ?? internalViewMode;

  return (
    <div className="space-y-3">
      {!hideSwitcher && notes.length > 0 ? (
        <div className="flex justify-end">
          <NotesViewModeSwitcher
            viewMode={viewMode}
            onChange={selectViewMode}
            testId={testIds.switcher}
          />
        </div>
      ) : null}

      <ul
        data-testid={testIds.list}
        data-view-mode={viewMode}
        className={
          viewMode === 'cards'
            ? 'grid note-card-grid gap-4'
            : 'grid grid-cols-1 gap-3'
        }
      >
        {notes.map((note) => {
          const href = getHref(note);
          const hasAbstract = typeof note.abstract === 'string' && note.abstract.trim().length > 0;
          const snippet = hasAbstract ? '' : toPlainTextSnippet(note.text, SUMMARY_MAX_LENGTH);
          const updatedAt = note.updatedAt ?? note.publishedAt ?? '';
          const metaPrefix = renderMetaPrefix ? renderMetaPrefix(note) : null;
          // The actions sit in the header, so a footer exists only for tags.
          const showFooter = note.tags.length > 0;

          return (
            <li key={note.id} data-testid={testIds.item} data-title={note.title} className="min-w-0">
              <Card
                onClick={(event) => {
                  if (shouldNavigateOnCardClick(event)) {
                    navigate(href);
                  }
                }}
                className="flex h-full cursor-pointer flex-col transition-colors hover:border-primary/40"
              >
                <CardHeader
                  data-card-region="header"
                  className={hasAbstract || snippet ? 'pb-2' : undefined}
                >
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="min-w-0 leading-snug">
                      <Link
                        to={href}
                        data-testid={testIds.title}
                        className="underline-offset-4 hover:underline"
                      >
                        {note.title}
                      </Link>
                    </CardTitle>
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {renderHeaderBadges ? renderHeaderBadges(note) : null}
                      <Badge variant="outline" data-testid={testIds.noteType} className="shrink-0">
                        {note.noteType.name}
                      </Badge>
                      {/* Last in the group, so it is always right of the badges. */}
                      {renderActions ? renderActions(note) : null}
                    </div>
                  </div>
                  <CardDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                    {metaPrefix ? (
                      <>
                        {metaPrefix}
                        <span aria-hidden="true">·</span>
                      </>
                    ) : null}
                    <time dateTime={updatedAt} data-testid={testIds.updated}>
                      {formatNoteDate(updatedAt)}
                    </time>
                  </CardDescription>
                </CardHeader>

                {hasAbstract || snippet ? (
                  <CardContent className="pt-0 text-sm text-muted-foreground">
                    {hasAbstract ? (
                      <div
                        data-testid={testIds.summary}
                        data-summary-source="abstract"
                        className="prose-sm max-w-none [&_p]:m-0 [&_p]:leading-relaxed"
                      >
                        <Markdown media="label">{note.abstract!}</Markdown>
                      </div>
                    ) : (
                      <p
                        data-testid={testIds.summary}
                        data-summary-source="snippet"
                        className="leading-relaxed"
                      >
                        {snippet}
                      </p>
                    )}
                  </CardContent>
                ) : null}

                {showFooter ? (
                  <CardFooter data-card-region="footer" className="mt-auto pt-3">
                    <div className="min-w-0">
                      {note.tags.length > 0 ? (
                        <TagList
                          tags={note.tags}
                          data-testid={testIds.tags}
                          itemTestId={testIds.tag}
                          getTagHref={getTagHref}
                          linked
                        />
                      ) : null}
                    </div>
                  </CardFooter>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

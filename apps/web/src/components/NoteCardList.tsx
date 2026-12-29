import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { NoteTypeView, TagView } from '@notes/shared';
import { FavoriteHeartButton } from '@/components/FavoriteHeartButton';
import { Markdown } from '@/components/Markdown';
import { CardVisual } from '@/components/NoteMedia';
import { TagList } from '@/components/TagList';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { shouldNavigateOnCardClick } from '@/lib/note-actions';
import { cardVisualCandidates } from '@/lib/note-media';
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

const LONG_PRESS_MS = 500;
const LONG_PRESS_SLOP_PX = 10;

export interface NoteCardItem {
  id: number;
  title: string;
  abstract: string | null;
  text: string;
  noteType: NoteTypeView;
  tags: TagView[];
  isFavorite?: boolean;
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

  // Touch has no hover: holding a finger on a card shows its details instead.
  // One card at a time; the list remembers which.
  const [revealedId, setRevealedId] = useState<number | null>(null);
  const longPressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
  const swallowClickRef = useRef(false);
  const touchingRef = useRef(false);

  function cancelLongPress(): void {
    touchingRef.current = false;
    if (longPressRef.current) {
      window.clearTimeout(longPressRef.current.timer);
      longPressRef.current = null;
    }
  }

  function startLongPress(event: ReactPointerEvent<HTMLElement>, noteId: number): void {
    if (event.pointerType !== 'touch') {
      return;
    }
    cancelLongPress();
    touchingRef.current = true;
    const timer = window.setTimeout(() => {
      longPressRef.current = null;
      // The finger is still down: lifting it must not open the note.
      swallowClickRef.current = true;
      setRevealedId(noteId);
    }, LONG_PRESS_MS);
    longPressRef.current = { timer, x: event.clientX, y: event.clientY };
  }

  // A finger that travels is scrolling, not pressing.
  function cancelLongPressOnMove(event: ReactPointerEvent<HTMLElement>): void {
    const press = longPressRef.current;
    if (
      press &&
      Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP_PX
    ) {
      cancelLongPress();
    }
  }

  // Touching anywhere else, or scrolling, puts the revealed card back to rest.
  useEffect(() => {
    if (revealedId === null) {
      return undefined;
    }
    function hide(event: Event): void {
      const target = event.target instanceof Element ? event.target : null;
      if (event.type === 'pointerdown' && target?.closest('.note-card[data-details="shown"]')) {
        return;
      }
      swallowClickRef.current = false;
      setRevealedId(null);
    }
    document.addEventListener('pointerdown', hide, true);
    window.addEventListener('scroll', hide, true);
    return () => {
      document.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('scroll', hide, true);
    };
  }, [revealedId]);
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
          // What the note embeds that a card can show. In the List view a card is
          // wide: under the title, which keeps the full width, its medium gets a
          // square at the left as tall as the text area, with the text to the
          // right; there audio counts too, as a symbol. In the Cards view it is a
          // small picture under the title.
          const wide = viewMode === 'list';
          const visuals = cardVisualCandidates(
            `${note.abstract ?? ''}\n${note.text}`,
            window.location.origin,
            { symbols: wide },
          );
          const tile = wide && visuals.length > 0;

          return (
            <li key={note.id} data-testid={testIds.item} data-title={note.title} className="min-w-0">
              <Card
                // At rest a card is its face: title and text. Its details sit
                // in two bands laid over it, shown while it is pointed at,
                // focused, has its menu open, or was long-pressed.
                data-details={revealedId === note.id ? 'shown' : 'hidden'}
                onClickCapture={(event) => {
                  // The click a finger sends on lifting after a long press.
                  if (swallowClickRef.current) {
                    swallowClickRef.current = false;
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}
                onClick={(event) => {
                  if (shouldNavigateOnCardClick(event)) {
                    navigate(href);
                  }
                }}
                onPointerDown={(event) => startLongPress(event, note.id)}
                onPointerMove={cancelLongPressOnMove}
                onPointerUp={cancelLongPress}
                onPointerCancel={cancelLongPress}
                onPointerLeave={cancelLongPress}
                onContextMenu={(event) => {
                  // A held finger asks for the details, not the browser's menu.
                  if (touchingRef.current || revealedId === note.id) {
                    event.preventDefault();
                  }
                }}
                className="note-card relative flex h-full max-h-[300px] min-h-[200px] cursor-pointer flex-col gap-0 transition-colors hover:border-primary/40"
              >
                <CardHeader data-card-region="face">
                  {/* Two lines at most; the rest of a long title is cut off. */}
                  <CardTitle className="line-clamp-2 min-w-0 leading-snug">
                    <Link
                      to={href}
                      data-testid={testIds.title}
                      title={note.title}
                      aria-describedby={`${testIds.item}-details-${note.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {note.title}
                    </Link>
                  </CardTitle>
                  {/* The details in words, for readers who do not see the bands. */}
                  <span id={`${testIds.item}-details-${note.id}`} className="sr-only">
                    {note.noteType.name}, updated {formatNoteDate(updatedAt)}
                    {note.isFavorite ? ', favorite' : ''}
                    {note.tags.length > 0
                      ? `, tagged ${note.tags.map((tag) => tag.name).join(', ')}`
                      : ''}
                  </span>
                </CardHeader>

                <div className={tile ? 'flex min-h-0 flex-1 gap-4 px-6 pt-2' : 'contents'}>
                {tile ? (
                  <>
                    <div
                      data-testid={`${testIds.item}-media`}
                      // A square beside the text, at most 120 pixels a side.
                      className="aspect-square max-h-[120px] min-h-28 shrink-0 self-stretch overflow-hidden rounded-md bg-muted empty:hidden"
                    >
                      <CardVisual
                        candidates={visuals}
                        variant="tile"
                        testId={`${testIds.item}-picture`}
                      />
                    </div>
                    {hasAbstract || snippet ? (
                      <CardContent
                        // Takes what the card's height leaves; longer text is cut off.
                        className="min-h-0 flex-1 overflow-hidden px-0 text-sm text-muted-foreground"
                      >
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
                  </>
                ) : visuals.length > 0 || hasAbstract || snippet ? (
                  <CardContent
                    // Takes what the card's height leaves; longer text is cut off.
                    className={`min-h-0 flex-1 overflow-hidden text-sm text-muted-foreground ${visuals.length > 0 ? 'pt-2' : ''}`}
                  >
                    {visuals.length > 0 ? (
                      <div className="float-left mt-0.5 mr-3 mb-1.5 max-w-[45%] empty:hidden">
                        <CardVisual candidates={visuals} testId={`${testIds.item}-picture`} />
                      </div>
                    ) : null}
                    {hasAbstract ? (
                      <div
                        data-testid={testIds.summary}
                        data-summary-source="abstract"
                        className="prose-sm max-w-none [&_p]:m-0 [&_p]:leading-relaxed"
                      >
                        <Markdown media="label">{note.abstract!}</Markdown>
                      </div>
                    ) : snippet ? (
                      <p
                        data-testid={testIds.summary}
                        data-summary-source="snippet"
                        className="leading-relaxed"
                      >
                        {snippet}
                      </p>
                    ) : null}
                  </CardContent>
                ) : null}
                </div>

                {/* Nothing of this band is drawn but its badges and its menu
                    button: the title stays readable beneath. The badges hang
                    from the card's top edge; the button sits level with the
                    title. */}
                <div
                  data-card-region="header"
                  className="note-card-band absolute top-0 right-0 flex max-w-full items-start gap-1.5 pr-3 pl-6"
                >
                  <div className="flex min-w-0 flex-wrap items-start justify-end gap-1.5 [&>*]:rounded-t-none [&>*]:border-t-0">
                    {renderHeaderBadges ? renderHeaderBadges(note) : null}
                    <Badge
                      variant="outline"
                      data-testid={testIds.noteType}
                      className="shrink-0 bg-card"
                    >
                      {note.noteType.name}
                    </Badge>
                  </div>
                  {/* Last in the row, so it is always right of the badges. */}
                  {renderActions ? (
                    <div className="mt-[1.1rem] shrink-0 rounded-md bg-card">
                      {renderActions(note)}
                    </div>
                  ) : null}
                </div>

                {/* Owner and date, and under them the tags when there are any. */}
                <div
                  data-card-region="footer"
                  className="note-card-band absolute inset-x-0 bottom-0 max-h-[max(50%,5rem)] space-y-1.5 overflow-y-auto rounded-b-xl border-t border-border/60 bg-muted/90 py-2.5 pr-12 pb-4 pl-6 backdrop-blur-sm"
                >
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                    {metaPrefix ? (
                      <>
                        {metaPrefix}
                        <span aria-hidden="true">·</span>
                      </>
                    ) : null}
                    <time dateTime={updatedAt} data-testid={testIds.updated}>
                      {formatNoteDate(updatedAt)}
                    </time>
                  </p>
                  {note.isFavorite || note.tags.length > 0 ? (
                    <TagList
                      tags={note.tags}
                      isFavorite={Boolean(note.isFavorite)}
                      data-testid={testIds.tags}
                      itemTestId={testIds.tag}
                      getTagHref={getTagHref}
                      linked
                    />
                  ) : null}
                </div>

                <FavoriteHeartButton
                  noteId={note.id}
                  isFavorite={Boolean(note.isFavorite)}
                  className="absolute right-3 bottom-2.5 z-30 bg-card/90 shadow-xs backdrop-blur-xs hover:bg-card"
                />
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

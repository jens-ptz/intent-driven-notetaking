import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { PublicNoteView } from '@notes/shared';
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
import { formatNoteDate, SUMMARY_MAX_LENGTH, toPlainTextSnippet } from '@/lib/note-summary';

export type PublicNotesViewMode = 'list' | 'cards';

const VIEW_MODE_STORAGE_KEY = 'public-notes-view';

function readStoredViewMode(): PublicNotesViewMode {
  try {
    return localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'cards' ? 'cards' : 'list';
  } catch {
    return 'list';
  }
}

/**
 * A list or card grid of notes as the public sees them, shared by the Public
 * Feed, the Category Page, the Owner Page and the Tag Page.
 */
export function PublicNoteList({ notes }: { notes: PublicNoteView[] }): JSX.Element {
  const [viewMode, setViewMode] = useState<PublicNotesViewMode>(readStoredViewMode);

  function selectViewMode(next: PublicNotesViewMode): void {
    setViewMode(next);
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, next);
    } catch {
      // Storage blocked: preference still applies for this render.
    }
  }

  return (
    <div className="space-y-3">
      {notes.length > 0 ? (
        <div className="flex justify-end">
          <div
            role="group"
            aria-label="Notes layout"
            data-testid="public-notes-view-switcher"
            className="inline-flex rounded-md border bg-card p-0.5 shadow-xs"
          >
            <Button
              type="button"
              size="sm"
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              aria-pressed={viewMode === 'list'}
              data-testid="view-mode-list"
              onClick={() => selectViewMode('list')}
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
              onClick={() => selectViewMode('cards')}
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
        </div>
      ) : null}

      <ul
        data-testid="public-notes-list"
        data-view-mode={viewMode}
        className={
          viewMode === 'cards'
            ? 'grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'
            : 'grid grid-cols-1 gap-3'
        }
      >
        {notes.map((note) => {
          const hasAbstract = typeof note.abstract === 'string' && note.abstract.trim().length > 0;
          const snippet = hasAbstract ? '' : toPlainTextSnippet(note.text, SUMMARY_MAX_LENGTH);
          const updatedAt = note.updatedAt ?? note.publishedAt;

          return (
            <li key={note.id} data-testid="feed-item" data-title={note.title} className="min-w-0">
              <Card className="flex h-full flex-col">
                <CardHeader className={hasAbstract || snippet ? 'pb-2' : undefined}>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="min-w-0 leading-snug">
                      <Link
                        to={`/public/notes/${note.id}`}
                        data-testid="feed-item-title"
                        className="underline-offset-4 hover:underline"
                      >
                        {note.title}
                      </Link>
                    </CardTitle>
                    <Badge variant="outline" data-testid="feed-item-note-type" className="shrink-0">
                      {note.noteType.name}
                    </Badge>
                  </div>
                  <CardDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                    <span>
                      by <OwnerLink userName={note.ownerUserName} testId="feed-item-owner" />
                    </span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={updatedAt} data-testid="feed-item-updated">
                      {formatNoteDate(updatedAt)}
                    </time>
                  </CardDescription>
                </CardHeader>
                {hasAbstract || snippet ? (
                  <CardContent className="pt-0 text-sm text-muted-foreground">
                    {hasAbstract ? (
                      <div
                        data-testid="feed-item-summary"
                        data-summary-source="abstract"
                        className="prose-sm max-w-none [&_p]:m-0 [&_p]:leading-relaxed"
                      >
                        <Markdown>{note.abstract!}</Markdown>
                      </div>
                    ) : (
                      <p
                        data-testid="feed-item-summary"
                        data-summary-source="snippet"
                        className="leading-relaxed"
                      >
                        {snippet}
                      </p>
                    )}
                  </CardContent>
                ) : null}
                {note.tags.length > 0 ? (
                  <CardFooter className="mt-auto pt-3">
                    <TagList
                      tags={note.tags}
                      data-testid="feed-item-tags"
                      itemTestId="feed-item-tag"
                      linked
                    />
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

/** A user name linking to that owner's Owner Page. */
export function OwnerLink({ userName, testId }: { userName: string; testId: string }): JSX.Element {
  return (
    <Link
      to={`/users/${encodeURIComponent(userName)}`}
      data-testid={testId}
      className="font-medium text-foreground underline-offset-4 hover:underline"
    >
      {userName}
    </Link>
  );
}

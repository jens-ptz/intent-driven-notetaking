import { Link } from 'react-router-dom';
import type { PublicNoteView } from '@notes/shared';
import { NoteCardList } from '@/components/NoteCardList';
import type { NoteCardListTestIds, NotesViewMode } from '@/components/NoteCardList';
import { noteDetailPath, notesListPath } from '@/lib/note-url';

export type PublicNotesViewMode = NotesViewMode;

const PUBLIC_TEST_IDS: NoteCardListTestIds = {
  switcher: 'public-notes-view-switcher',
  list: 'public-notes-list',
  item: 'feed-item',
  title: 'feed-item-title',
  noteType: 'feed-item-note-type',
  updated: 'feed-item-updated',
  summary: 'feed-item-summary',
  tags: 'feed-item-tags',
  tag: 'feed-item-tag',
};

/**
 * A list or card grid of notes as the public sees them, shared by the Public
 * Feed, the Category Page, and the Owner Page.
 */
export function PublicNoteList({
  notes,
  selectedTags = [],
  noteType,
  viewMode,
  hideSwitcher,
}: {
  notes: PublicNoteView[];
  selectedTags?: readonly string[];
  noteType?: string;
  viewMode?: NotesViewMode;
  hideSwitcher?: boolean;
}): JSX.Element {
  return (
    <NoteCardList
      notes={notes}
      getHref={(note) => noteDetailPath('public', note, selectedTags)}
      getTagHref={(tagName) => notesListPath('public', [tagName], noteType)}
      testIds={PUBLIC_TEST_IDS}
      viewMode={viewMode}
      hideSwitcher={hideSwitcher}
      renderMetaPrefix={(note) => (
        <span>
          by <OwnerLink userName={note.ownerUserName} testId="feed-item-owner" />
        </span>
      )}
    />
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

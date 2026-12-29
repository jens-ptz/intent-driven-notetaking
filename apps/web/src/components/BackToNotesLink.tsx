import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { notesListPath } from '@/lib/note-url';
import type { Universe } from './Layout';

export interface BackToNotesLinkProps {
  universe: Universe;
  selectedTags: readonly string[];
  noteType?: string;
  status?: string;
}

/**
 * Ghost navigation link shown above a Note detail card, returning the reader
 * straight to the list view carrying the active tag (and note-type/status) filters.
 */
export function BackToNotesLink({
  universe,
  selectedTags,
  noteType,
  status,
}: BackToNotesLinkProps): JSX.Element {
  const href = notesListPath(universe, selectedTags, noteType, status);
  const tagSummary = selectedTags.map((tag) => `#${tag}`).join(', ');

  return (
    <div className="mb-2">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2.5 max-w-full text-muted-foreground"
      >
        <Link to={href} data-testid="note-back-to-list" className="min-w-0">
          <span aria-hidden="true">←</span>
          <span className="shrink-0">Back to notes</span>
          {tagSummary ? (
            <span className="truncate text-xs text-muted-foreground/80">({tagSummary})</span>
          ) : null}
        </Link>
      </Button>
    </div>
  );
}

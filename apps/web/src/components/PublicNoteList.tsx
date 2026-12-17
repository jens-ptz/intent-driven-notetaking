import { Link } from 'react-router-dom';
import type { PublicNoteView } from '@notes/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * A list of notes as the public sees them, shared by the Public Feed, the
 * Owner Page and the Tag Page. Every entry links to the note and to its
 * owner's page.
 */
export function PublicNoteList({ notes }: { notes: PublicNoteView[] }): JSX.Element {
  return (
    <ul className="grid gap-3">
      {notes.map((note) => (
        <li key={note.id} data-testid="feed-item" data-title={note.title}>
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle>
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
              <CardDescription>
                by <OwnerLink userName={note.ownerUserName} testId="feed-item-owner" />
              </CardDescription>
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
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

import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { notesListPath } from '@/lib/note-url';

/**
 * A note's tags as a row of badges. With `linked`, each badge opens that
 * tag's listing; the editor leaves it off and shows plain badges.
 */
export function TagList({
  tags,
  itemTestId,
  linked = false,
  getTagHref,
  ...props
}: {
  tags: { id: number; name: string }[];
  itemTestId: string;
  linked?: boolean;
  getTagHref?: (name: string) => string;
} & React.ComponentProps<'ul'>): JSX.Element {
  return (
    <ul className="flex flex-wrap gap-2" {...props}>
      {tags.map((tag) => (
        <li key={tag.id}>
          {linked ? (
            <Badge asChild variant="secondary">
              <Link
                to={getTagHref ? getTagHref(tag.name) : notesListPath('public', [tag.name])}
                data-testid={itemTestId}
              >
                {tag.name}
              </Link>
            </Badge>
          ) : (
            <Badge variant="secondary" data-testid={itemTestId}>
              {tag.name}
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

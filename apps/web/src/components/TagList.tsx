import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { notesListPath } from '@/lib/note-url';
import { FAVORITE_PSEUDO_TAG } from '@/lib/tag-selection';

/**
 * A note's tags as a row of badges. With `linked`, each badge opens that
 * tag's listing; the editor leaves it off and shows plain badges. When
 * `isFavorite` is true, prepends a clickable `favorite` pseudo-tag badge.
 */
export function TagList({
  tags,
  isFavorite = false,
  itemTestId,
  linked = false,
  getTagHref,
  ...props
}: {
  tags: { id: number; name: string }[];
  isFavorite?: boolean;
  itemTestId: string;
  linked?: boolean;
  getTagHref?: (name: string) => string;
} & React.ComponentProps<'ul'>): JSX.Element {
  const favoriteHref = getTagHref
    ? getTagHref(FAVORITE_PSEUDO_TAG)
    : notesListPath('public', [FAVORITE_PSEUDO_TAG]);

  const favoriteContent = (
    <span className="inline-flex items-center gap-1">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-3 w-3 shrink-0 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
      <span>{FAVORITE_PSEUDO_TAG}</span>
    </span>
  );

  return (
    <ul className="flex flex-wrap gap-2" {...props}>
      {isFavorite ? (
        <li key={`pseudo:${FAVORITE_PSEUDO_TAG}`}>
          {linked ? (
            <Badge asChild variant="secondary" size="sm">
              <Link
                to={favoriteHref}
                data-testid={itemTestId}
                data-tag={FAVORITE_PSEUDO_TAG}
                data-pseudo="true"
              >
                {favoriteContent}
              </Link>
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              size="sm"
              data-testid={itemTestId}
              data-tag={FAVORITE_PSEUDO_TAG}
              data-pseudo="true"
            >
              {favoriteContent}
            </Badge>
          )}
        </li>
      ) : null}
      {tags.map((tag) => (
        <li key={tag.id}>
          {linked ? (
            <Badge asChild variant="secondary" size="sm">
              <Link
                to={getTagHref ? getTagHref(tag.name) : notesListPath('public', [tag.name])}
                data-testid={itemTestId}
              >
                {tag.name}
              </Link>
            </Badge>
          ) : (
            <Badge variant="secondary" size="sm" data-testid={itemTestId}>
              {tag.name}
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

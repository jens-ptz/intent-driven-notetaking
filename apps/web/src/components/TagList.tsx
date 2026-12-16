import { Badge } from '@/components/ui/badge';

/** A note's tags as a row of badges. */
export function TagList({
  tags,
  itemTestId,
  ...props
}: {
  tags: { id: number; name: string }[];
  itemTestId: string;
} & React.ComponentProps<'ul'>): JSX.Element {
  return (
    <ul className="flex flex-wrap gap-2" {...props}>
      {tags.map((tag) => (
        <li key={tag.id}>
          <Badge variant="secondary" data-testid={itemTestId}>
            {tag.name}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

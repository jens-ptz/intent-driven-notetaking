import { Link } from 'react-router-dom';
import type { CategoryView } from '@notes/shared';
import { Badge } from '@/components/ui/badge';

/**
 * A note's categories as a row of badges. With `linked`, each badge opens that
 * category's Category Page; the editor leaves it off and shows plain badges.
 */
export function CategoryList({
  categories,
  itemTestId,
  linked = false,
  ...props
}: {
  categories: Pick<CategoryView, 'id' | 'name' | 'slug'>[];
  itemTestId: string;
  linked?: boolean;
} & React.ComponentProps<'ul'>): JSX.Element {
  return (
    <ul className="flex flex-wrap gap-2" {...props}>
      {categories.map((category) => (
        <li key={category.id}>
          {linked ? (
            <Badge asChild variant="outline">
              <Link to={`/categories/${encodeURIComponent(category.slug)}`} data-testid={itemTestId}>
                {category.name}
              </Link>
            </Badge>
          ) : (
            <Badge variant="outline" data-testid={itemTestId}>
              {category.name}
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

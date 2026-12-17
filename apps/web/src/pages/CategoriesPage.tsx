import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function CategoriesPage(): JSX.Element {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
  });

  return (
    <section data-testid="categories-page" className="space-y-6">
      <PageHeader
        title="Categories"
        description={data ? `${data.items.length} curated categories.` : undefined}
      />
      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="categories-empty" className="text-sm text-muted-foreground">
          No categories yet.
        </p>
      ) : null}
      {data && data.items.length > 0 ? (
        <ul data-testid="category-list" className="grid gap-3 sm:grid-cols-2">
          {data.items.map((category) => (
            <li key={category.id}>
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    <Link
                      to={`/categories/${encodeURIComponent(category.slug)}`}
                      data-testid="category-list-item"
                      className="hover:underline"
                    >
                      {category.name}
                    </Link>
                  </CardTitle>
                  {category.description ? (
                    <CardDescription>{category.description}</CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent className="pt-0 text-xs text-muted-foreground">
                  /{category.slug}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

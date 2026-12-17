import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { groupCategories } from '@/lib/category-groups';

export function CategoriesPage(): JSX.Element {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
  });

  const sections = useMemo(() => groupCategories(data?.items ?? []), [data?.items]);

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
      {sections.length > 0 ? (
        <div data-testid="category-list" className="space-y-8">
          {sections.map((section) => (
            <section
              key={section.group}
              data-testid="category-index-group"
              data-group={section.group}
              data-group-label={section.label}
              className="space-y-3"
            >
              <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                {section.label}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {section.items.map((category) => (
                  <li key={category.id}>
                    <Card className="h-full">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between gap-2 text-base">
                          <Link
                            to={`/categories/${encodeURIComponent(category.slug)}`}
                            data-testid="category-list-item"
                            className="hover:underline"
                          >
                            {category.name}
                          </Link>
                          <span className="text-xs font-normal text-muted-foreground tabular-nums">
                            {category.noteCount ?? 0}
                          </span>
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
            </section>
          ))}
        </div>
      ) : null}
    </section>
  );
}

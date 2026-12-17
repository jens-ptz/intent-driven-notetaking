import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PublicNoteList } from '@/components/PublicNoteList';
import { Alert, AlertDescription } from '@/components/ui/alert';

/**
 * Every note on the Public Feed that carries one live category, whoever owns
 * it. An unknown or soft-deleted slug reports that the category does not exist.
 */
export function CategoryPage(): JSX.Element {
  const { slug = '' } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-category', slug],
    queryFn: () => api.categoryNotes(slug),
    retry: false,
  });

  if (isLoading) {
    return <Loading />;
  }

  if (isError || !data) {
    return (
      <Alert role="status" data-testid="category-not-found">
        <AlertDescription>That category does not exist.</AlertDescription>
      </Alert>
    );
  }

  return (
    <section data-testid="category-page" data-category={data.category.slug} className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Category</p>
        <h1 data-testid="category-page-name" className="text-2xl font-semibold tracking-tight">
          {data.category.name}
        </h1>
        {data.category.description ? (
          <p data-testid="category-page-description" className="text-sm text-muted-foreground">
            {data.category.description}
          </p>
        ) : null}
      </div>
      {data.items.length === 0 ? (
        <p data-testid="category-page-empty" className="text-sm text-muted-foreground">
          No published note carries this category.
        </p>
      ) : null}
      <PublicNoteList notes={data.items} />
    </section>
  );
}

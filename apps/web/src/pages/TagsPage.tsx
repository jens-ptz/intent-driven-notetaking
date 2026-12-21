import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { TagList } from '@/components/TagList';
import { Card, CardContent } from '@/components/ui/card';
import { usePageMeta } from '@/lib/use-page-meta';

export function TagsPage(): JSX.Element {
  const { data, isLoading } = useQuery({ queryKey: ['tags'], queryFn: () => api.publicTags() });
  usePageMeta({ title: 'Tags', canonicalPath: '/tags' });

  return (
    <section data-testid="tags-page" className="space-y-6">
      <PageHeader
        title="Tags"
        description={data ? `${data.items.length} tags on published notes.` : undefined}
      />
      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="tags-empty" className="text-sm text-muted-foreground">
          No tags yet.
        </p>
      ) : null}
      {data && data.items.length > 0 ? (
        <Card>
          <CardContent>
            <TagList tags={data.items} data-testid="tag-list" itemTestId="tag-list-item" linked />
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}

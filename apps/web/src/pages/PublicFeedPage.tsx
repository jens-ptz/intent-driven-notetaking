import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicNoteList } from '@/components/PublicNoteList';

export function PublicFeedPage(): JSX.Element {
  const { data, isLoading } = useQuery({ queryKey: ['public-feed'], queryFn: () => api.publicFeed() });

  return (
    <section data-testid="public-feed" className="space-y-6">
      <PageHeader title="Public notes" />
      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="feed-empty" className="text-sm text-muted-foreground">
          Nothing published yet.
        </p>
      ) : null}
      {data ? <PublicNoteList notes={data.items} /> : null}
    </section>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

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
      <ul className="grid gap-3">
        {data?.items.map((note) => (
          <li key={note.id} data-testid="feed-item">
            <Card>
              <CardHeader>
                <CardTitle>
                  <Link
                    to={`/public/notes/${note.id}`}
                    data-testid="feed-item-title"
                    className="underline-offset-4 hover:underline"
                  >
                    {note.title}
                  </Link>
                </CardTitle>
                <CardDescription>by {note.ownerUserName}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

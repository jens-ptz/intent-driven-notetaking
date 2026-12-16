import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicNoteList } from '@/components/PublicNoteList';
import { Alert, AlertDescription } from '@/components/ui/alert';

/**
 * One owner's notes on the Public Feed. It shows the user name and nothing
 * else about the account, and it looks the same to every viewer - the owner
 * included. An owner with nothing public has no page at all.
 */
export function OwnerPage(): JSX.Element {
  const { userName = '' } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['owner-notes', userName],
    queryFn: () => api.ownerNotes(userName),
  });

  if (isLoading) {
    return <Loading />;
  }
  if (isError || !data) {
    return (
      <Alert role="status" data-testid="page-not-found">
        <AlertDescription>This page does not exist.</AlertDescription>
      </Alert>
    );
  }

  return (
    <section data-testid="owner-page" data-user-name={userName} className="space-y-6">
      <div className="space-y-1">
        <h1 data-testid="owner-page-name" className="text-2xl font-semibold tracking-tight">
          {userName}
        </h1>
        <p className="text-sm text-muted-foreground">
          {data.items.length === 1 ? '1 published note' : `${data.items.length} published notes`}
        </p>
      </div>
      <PublicNoteList notes={data.items} />
    </section>
  );
}

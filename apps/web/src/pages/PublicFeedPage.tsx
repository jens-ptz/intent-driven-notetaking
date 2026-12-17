import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicNoteList } from '@/components/PublicNoteList';

export function PublicFeedPage(): JSX.Element {
  const [searchParams, setSearchParams] = useSearchParams();
  const noteType = searchParams.get('noteType') ?? '';

  const { data: noteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['public-feed', noteType],
    queryFn: () => api.publicFeed(noteType ? { noteType } : undefined),
  });

  function handleNoteTypeChange(nextSlug: string): void {
    const next = new URLSearchParams(searchParams);
    if (nextSlug) {
      next.set('noteType', nextSlug);
    } else {
      next.delete('noteType');
    }
    setSearchParams(next);
  }

  return (
    <section data-testid="public-feed" className="space-y-6">
      <PageHeader
        title="Public notes"
        action={
          noteTypes && noteTypes.items.length > 0 ? (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Type</span>
              <select
                aria-label="Filter by note type"
                data-testid="feed-note-type-filter"
                value={noteType}
                onChange={(event) => handleNoteTypeChange(event.target.value)}
                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">All types</option>
                {noteTypes.items.map((nt) => (
                  <option key={nt.id} value={nt.slug}>
                    {nt.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null
        }
      />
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

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PublicNoteList } from '@/components/PublicNoteList';

/**
 * Every note on the Public Feed that carries one tag, whoever owns it. A tag
 * with nothing published - or a name no tag has - shows an empty page rather
 * than an error, exactly as the feed's tag filter answers.
 */
export function TagPage(): JSX.Element {
  const { name = '' } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['public-feed', 'tag', name],
    queryFn: () => api.publicFeed(name),
  });

  return (
    <section data-testid="tag-page" data-tag={name} className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Tag</p>
        <h1 data-testid="tag-page-name" className="text-2xl font-semibold tracking-tight">
          {name}
        </h1>
      </div>
      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="tag-page-empty" className="text-sm text-muted-foreground">
          No published note carries this tag.
        </p>
      ) : null}
      {data ? <PublicNoteList notes={data.items} /> : null}
    </section>
  );
}

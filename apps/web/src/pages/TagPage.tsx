import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PublicNoteList } from '@/components/PublicNoteList';
import { parseSelectedTags } from '@/lib/tag-selection';

/**
 * Every note on the Public Feed that carries one tag—or all selected tags when
 * narrowed via `?with=a,b`—whoever owns it. A tag with nothing published or an
 * unknown name shows an empty page rather than an error.
 */
export function TagPage(): JSX.Element {
  const { name = '' } = useParams();
  const [searchParams] = useSearchParams();
  const selectedTags = useMemo(
    () => parseSelectedTags(name, searchParams),
    [name, searchParams],
  );
  const selectionKey = selectedTags.join(',');

  const { data, isLoading } = useQuery({
    queryKey: ['public-feed', 'tags', selectionKey],
    queryFn: () => api.publicFeed({ tags: selectedTags }),
  });

  return (
    <section data-testid="tag-page" data-tag={selectionKey} className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">
          {selectedTags.length > 1 ? 'Tags' : 'Tag'}
        </p>
        <h1 data-testid="tag-page-name" className="text-2xl font-semibold tracking-tight">
          {selectedTags.join(' + ')}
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

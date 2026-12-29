import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useSession } from '../session';
import { Markdown } from '../components/Markdown';
import { BackToNotesLink } from '@/components/BackToNotesLink';
import { CategoryList } from '@/components/CategoryList';
import { FavoriteHeartButton } from '@/components/FavoriteHeartButton';
import { Loading } from '@/components/Loading';
import { OwnerLink } from '@/components/PublicNoteList';
import { TagList } from '@/components/TagList';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { FEATURES } from '@/lib/features';
import { formatNoteDate, toPlainTextSnippet } from '@/lib/note-summary';
import { formatNoteSlug, parseNoteIdParam, parseTagsParam } from '@/lib/note-url';
import { usePageMeta } from '@/lib/use-page-meta';

export function PublicNotePage(): JSX.Element {
  const { idSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const [searchParams] = useSearchParams();
  const selectedTags = useMemo(() => parseTagsParam(searchParams), [searchParams]);
  const noteType = searchParams.get('noteType') ?? undefined;
  const noteId = parseNoteIdParam(idSlug);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-note', noteId, user?.id ?? 'anon'],
    queryFn: () => api.publicNote(noteId!),
    enabled: noteId !== undefined,
  });

  useEffect(() => {
    if (!data) {
      return;
    }
    const canonical = formatNoteSlug(data);
    if (idSlug !== canonical) {
      navigate(`/public/notes/${canonical}${location.search}${location.hash}`, { replace: true });
    }
  }, [data, idSlug, location.search, location.hash, navigate]);

  useEffect(() => {
    if (!data?.id || !user) {
      return;
    }
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
      queryClient.invalidateQueries({ queryKey: ['tags'] }),
    ]);
  }, [data?.id, user, queryClient]);

  const description = data
    ? toPlainTextSnippet(data.abstract?.trim() ? data.abstract : data.text, 160)
    : undefined;
  const isMissing = noteId === undefined || (!isLoading && (isError || !data));

  usePageMeta({
    title: data?.title,
    description,
    canonicalPath: data ? `/public/notes/${formatNoteSlug(data)}` : undefined,
    noindex: isMissing,
  });

  if (noteId !== undefined && isLoading) {
    return <Loading />;
  }
  if (noteId === undefined || isError || !data) {
    return (
      <Alert role="status" data-testid="note-missing">
        <AlertDescription>That note does not exist.</AlertDescription>
      </Alert>
    );
  }

  return (
    <article data-testid="public-note">
      <BackToNotesLink universe="public" selectedTags={selectedTags} noteType={noteType} />
      <Card>
        <CardHeader className="space-y-1.5 border-b pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 data-testid="note-title" className="text-3xl font-semibold tracking-tight">
              {data.title}
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <FavoriteHeartButton noteId={data.id} isFavorite={Boolean(data.isFavorite)} />
              <Badge variant="outline" data-testid="note-type" className="shrink-0">
                {data.noteType.name}
              </Badge>
            </div>
          </div>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>
              by <OwnerLink userName={data.ownerUserName} testId="note-owner" />
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Updated{' '}
              <time dateTime={data.updatedAt ?? data.publishedAt} data-testid="note-updated">
                {formatNoteDate(data.updatedAt ?? data.publishedAt)}
              </time>
            </span>
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {data.abstract && data.abstract.trim().length > 0 ? (
            <div
              data-testid="note-abstract"
              className="rounded-r-md border-l-2 border-primary/50 bg-background/70 py-2.5 pr-4 pl-4 text-base text-muted-foreground [&_p]:m-0"
            >
              <Markdown>{data.abstract}</Markdown>
            </div>
          ) : null}
          <Markdown>{data.text}</Markdown>
        </CardContent>

        {(FEATURES.categories && data.categories.length > 0) ||
        data.tags.length > 0 ||
        Boolean(data.isFavorite) ? (
          <CardFooter className="flex flex-col items-start gap-3 border-t pt-5">
            {FEATURES.categories && data.categories.length > 0 ? (
              <CategoryList
                categories={data.categories}
                data-testid="note-categories"
                itemTestId="note-category"
                linked
              />
            ) : null}
            {data.isFavorite || data.tags.length > 0 ? (
              <TagList
                tags={data.tags}
                isFavorite={Boolean(data.isFavorite)}
                data-testid="note-tags"
                itemTestId="note-tag"
                linked
              />
            ) : null}
          </CardFooter>
        ) : null}
      </Card>
    </article>
  );
}

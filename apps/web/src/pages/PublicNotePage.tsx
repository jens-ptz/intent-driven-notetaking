import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Markdown } from '../components/Markdown';
import { CategoryList } from '@/components/CategoryList';
import { Loading } from '@/components/Loading';
import { OwnerLink } from '@/components/PublicNoteList';
import { TagList } from '@/components/TagList';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { FEATURES } from '@/lib/features';
import { formatNoteDate } from '@/lib/note-summary';

export function PublicNotePage(): JSX.Element {
  const { id } = useParams();
  const noteId = Number(id);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-note', noteId],
    queryFn: () => api.publicNote(noteId),
  });

  if (isLoading) {
    return <Loading />;
  }
  if (isError || !data) {
    return (
      <Alert role="status" data-testid="note-missing">
        <AlertDescription>That note does not exist.</AlertDescription>
      </Alert>
    );
  }

  return (
    <article data-testid="public-note">
      <Card>
        <CardHeader className="space-y-1.5 border-b pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 data-testid="note-title" className="text-3xl font-semibold tracking-tight">
              {data.title}
            </h1>
            <Badge variant="outline" data-testid="note-type" className="shrink-0">
              {data.noteType.name}
            </Badge>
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

        {(FEATURES.categories && data.categories.length > 0) || data.tags.length > 0 ? (
          <CardFooter className="flex flex-col items-start gap-3 border-t pt-5">
            {FEATURES.categories && data.categories.length > 0 ? (
              <CategoryList
                categories={data.categories}
                data-testid="note-categories"
                itemTestId="note-category"
                linked
              />
            ) : null}
            {data.tags.length > 0 ? (
              <TagList tags={data.tags} data-testid="note-tags" itemTestId="note-tag" linked />
            ) : null}
          </CardFooter>
        ) : null}
      </Card>
    </article>
  );
}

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
    <article data-testid="public-note" className="space-y-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 data-testid="note-title" className="text-3xl font-semibold tracking-tight">
            {data.title}
          </h1>
          <Badge variant="outline" data-testid="note-type">
            {data.noteType.name}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          by <OwnerLink userName={data.ownerUserName} testId="note-owner" />
        </p>
      </header>
      <Markdown>{data.text}</Markdown>
      {data.categories.length > 0 ? (
        <CategoryList
          categories={data.categories}
          data-testid="note-categories"
          itemTestId="note-category"
          linked
        />
      ) : null}
      <TagList tags={data.tags} data-testid="note-tags" itemTestId="note-tag" linked />
    </article>
  );
}

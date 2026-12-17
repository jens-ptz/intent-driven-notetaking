import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { Markdown } from '../components/Markdown';
import { CategoryList } from '@/components/CategoryList';
import { groupCategories } from '@/lib/category-groups';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicationBadge } from '@/components/PublicationBadge';
import { TagList } from '@/components/TagList';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export function NoteEditorPage(): JSX.Element {
  const { id } = useParams();
  const isNew = id === undefined;
  const noteId = isNew ? undefined : Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['note', noteId],
    queryFn: () => api.note(noteId!),
    enabled: !isNew && noteId !== undefined,
  });
  const { data: allCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.publicCategories(),
  });
  const { data: allNoteTypes } = useQuery({
    queryKey: ['note-types'],
    queryFn: () => api.publicNoteTypes(),
  });
  const groupedCategories = useMemo(
    () => groupCategories(allCategories?.items ?? []),
    [allCategories?.items],
  );

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [selectedNoteTypeId, setSelectedNoteTypeId] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (isNew && selectedNoteTypeId === undefined && allNoteTypes?.items.length) {
      const standard =
        allNoteTypes.items.find((nt) => nt.slug === 'standard') ?? allNoteTypes.items[0];
      if (standard) {
        setSelectedNoteTypeId(standard.id);
      }
    }
  }, [isNew, selectedNoteTypeId, allNoteTypes?.items]);

  useEffect(() => {
    if (data) {
      setTitle(data.title);
      setText(data.text);
      setTags(data.tags.map((tag) => tag.name).join(', '));
      setSelectedCategoryIds(data.categories.map((category) => category.id));
    }
  }, [data]);

  function toggleCategory(categoryId: number): void {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId) ? prev.filter((item) => item !== categoryId) : [...prev, categoryId],
    );
  }

  const parsedTags = () =>
    tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');

  const save = useMutation({
    mutationFn: async () => {
      if (isNew) {
        return api.createNote({
          title,
          text,
          noteTypeId: selectedNoteTypeId,
          tags: parsedTags(),
          categoryIds: selectedCategoryIds,
        });
      }
      return api.updateNote(noteId!, {
        title,
        text,
        tags: parsedTags(),
        categoryIds: selectedCategoryIds,
      });
    },
    onSuccess: async (saved) => {
      setError(undefined);
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
      if (isNew) {
        queryClient.setQueryData(['note', saved.id], saved);
        navigate(`/notes/${saved.id}/edit`, { replace: true });
      } else {
        await queryClient.invalidateQueries({ queryKey: ['note', noteId] });
      }
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not save'),
  });

  const requestPublication = useMutation({
    mutationFn: () => api.requestPublication(noteId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['note', noteId] });
      await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
    },
  });

  if (!isNew && !data) {
    return <Loading />;
  }

  return (
    <section data-testid="note-editor" className="space-y-6">
      <PageHeader
        title={isNew ? 'New note' : 'Edit note'}
        description={
          isNew ? (
            'Choose a note type and write your note. Once saved, the note type is fixed.'
          ) : (
            <>
              This note is <PublicationBadge state={data!.publicationState} data-testid="editor-state" />.
            </>
          )
        }
      />

      {/* The design's mitigation for ADR-0005: warn before an edit knocks a
          published note out of the feed. */}
      {!isNew && data?.publicationState === 'PUBLISHED' ? (
        <Alert role="status" data-testid="republish-warning">
          <AlertDescription>
            Saving a change to a published note takes it off the public feed until an administrator
            approves it again.
          </AlertDescription>
        </Alert>
      ) : null}

      {!isNew && data?.rejectionReason ? (
        <Alert role="status" data-testid="rejection-reason">
          <AlertDescription>
            An administrator rejected this note: {data.rejectionReason}
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormField label="Title" htmlFor="editor-title">
                <Input
                  id="editor-title"
                  data-testid="editor-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </FormField>
            </div>
            <div>
              {isNew ? (
                <FormField label="Note type" htmlFor="editor-note-type-select">
                  <select
                    id="editor-note-type-select"
                    data-testid="editor-note-type-select"
                    value={selectedNoteTypeId ?? ''}
                    onChange={(event) => setSelectedNoteTypeId(Number(event.target.value))}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {allNoteTypes?.items.map((nt) => (
                      <option key={nt.id} value={nt.id}>
                        {nt.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Note type</p>
                  <div className="flex h-9 items-center">
                    <Badge variant="secondary" data-testid="editor-note-type-fixed">
                      {data!.noteType.name}
                    </Badge>
                  </div>
                </div>
              )}
            </div>
          </div>

          <FormField label="Body (markdown)" htmlFor="editor-text">
            <Textarea
              id="editor-text"
              data-testid="editor-text"
              rows={10}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </FormField>

          <FormField label="Tags (comma separated)" htmlFor="editor-tags">
            <Input
              id="editor-tags"
              data-testid="editor-tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
            />
          </FormField>

          {!isNew && data ? (
            <TagList tags={data.tags} data-testid="editor-tag-list" itemTestId="editor-tag" />
          ) : null}

          {groupedCategories.length > 0 ? (
            <div className="space-y-3" data-testid="editor-categories">
              <p className="text-sm font-medium">Categories</p>
              {groupedCategories.map((section) => (
                <div
                  key={section.group}
                  data-testid="editor-category-group"
                  data-group-label={section.label}
                  className="space-y-1.5"
                >
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {section.label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {section.items.map((category) => {
                      const checked = selectedCategoryIds.includes(category.id);
                      return (
                        <label
                          key={category.id}
                          data-testid="editor-category-option"
                          data-category-name={category.name}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(category.id)}
                          />
                          <span>{category.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!isNew && data && data.categories.length > 0 ? (
            <CategoryList
              categories={data.categories}
              data-testid="editor-category-list"
              itemTestId="editor-category"
            />
          ) : null}
        </CardContent>
        <CardFooter className="gap-2">
          <Button type="button" data-testid="editor-save" onClick={() => save.mutate()}>
            Save
          </Button>
          {!isNew && data?.publicationState === 'PRIVATE' ? (
            <Button
              type="button"
              variant="outline"
              data-testid="editor-request-publication"
              onClick={() => requestPublication.mutate()}
            >
              Request publication
            </Button>
          ) : null}
        </CardFooter>
      </Card>

      {error ? (
        <Alert variant="destructive" data-testid="editor-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Preview</h2>
          </CardTitle>
        </CardHeader>
        <CardContent data-testid="editor-preview">
          <Markdown>{text}</Markdown>
        </CardContent>
      </Card>
    </section>
  );
}

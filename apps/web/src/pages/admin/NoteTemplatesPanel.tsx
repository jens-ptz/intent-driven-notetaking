import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { AdminNoteTypeView, NoteTemplateView } from '@notes/shared';
import { api } from '../../api/client';
import { FormField } from '@/components/FormField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

/**
 * The Note Templates of one Note Type: list, add, edit and delete. Shown for
 * every Note Type, locked or not, because a template is only copied into a
 * note when the note is written and so never affects existing notes.
 */
export function NoteTemplatesPanel({ noteType }: { noteType: AdminNoteTypeView }): JSX.Element {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-note-templates', noteType.id],
    queryFn: () => api.adminNoteTemplates(noteType.id),
  });

  const [newName, setNewName] = useState('');
  const [newBody, setNewBody] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editBody, setEditBody] = useState('');
  const [error, setError] = useState<string | undefined>();

  const invalidate = async (): Promise<void> => {
    setError(undefined);
    await queryClient.invalidateQueries({ queryKey: ['admin-note-templates', noteType.id] });
    await queryClient.invalidateQueries({ queryKey: ['note-templates', noteType.id] });
    // The note types list shows each type's template count.
    await queryClient.invalidateQueries({ queryKey: ['admin-note-types'] });
  };
  const fail =
    (fallback: string) =>
    (caught: unknown): void =>
      setError(caught instanceof Error ? caught.message : fallback);

  const create = useMutation({
    mutationFn: () => api.createNoteTemplate(noteType.id, { name: newName, body: newBody }),
    onSuccess: async () => {
      setNewName('');
      setNewBody('');
      await invalidate();
    },
    onError: fail('Could not add the template'),
  });

  const update = useMutation({
    mutationFn: (id: number) =>
      api.updateNoteTemplate(noteType.id, id, { name: editName, body: editBody }),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
    },
    onError: fail('Could not save the template'),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteNoteTemplate(noteType.id, id),
    onSuccess: invalidate,
    onError: fail('Could not delete the template'),
  });

  function startEdit(template: NoteTemplateView): void {
    setEditingId(template.id);
    setEditName(template.name);
    setEditBody(template.body);
    setError(undefined);
  }

  function handleCreate(event: FormEvent): void {
    event.preventDefault();
    create.mutate();
  }

  const templates = data?.items ?? [];
  const nameId = `admin-note-template-name-${noteType.id}`;
  const bodyId = `admin-note-template-body-${noteType.id}`;

  return (
    <div
      data-testid="admin-note-templates-panel"
      data-note-type-name={noteType.name}
      className="space-y-4 py-2"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Templates for {noteType.name}</h3>
        <p className="text-xs text-muted-foreground">
          A template is markdown an author can start a new note of this type from. Write{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono">{'{{content}}'}</code> where text
          the author has already written should go; without it, her text follows the template.
        </p>
      </div>

      {error ? (
        <Alert variant="destructive" data-testid="admin-note-template-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <p className="text-sm text-muted-foreground">Loading templates…</p> : null}

      {data && templates.length === 0 ? (
        <p data-testid="admin-note-templates-empty" className="text-sm text-muted-foreground">
          This note type has no templates yet.
        </p>
      ) : null}

      {templates.length > 0 ? (
        <ul data-testid="admin-note-template-list" className="space-y-2">
          {templates.map((template) => (
            <li
              key={template.id}
              data-testid="admin-note-template-item"
              data-template-name={template.name}
              className="rounded-md border bg-background p-3"
            >
              {editingId === template.id ? (
                <div className="grid gap-3">
                  <Input
                    aria-label="Edit template name"
                    data-testid="admin-note-template-edit-name"
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                  />
                  <Textarea
                    aria-label="Edit template body"
                    data-testid="admin-note-template-edit-body"
                    value={editBody}
                    onChange={(event) => setEditBody(event.target.value)}
                    rows={6}
                    className="font-mono text-sm"
                  />
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      data-testid="admin-note-template-edit-save"
                      onClick={() => update.mutate(template.id)}
                    >
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      data-testid="admin-note-template-edit-cancel"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium" data-testid="admin-note-template-item-name">
                      {template.name}
                    </p>
                    <pre className="line-clamp-3 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
                      {template.body}
                    </pre>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      data-testid="admin-note-template-edit"
                      onClick={() => startEdit(template)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      data-testid="admin-note-template-delete"
                      onClick={() => remove.mutate(template.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={handleCreate} className="grid gap-3 rounded-md border border-dashed p-3">
        <FormField label="Template name" htmlFor={nameId}>
          <Input
            id={nameId}
            data-testid="admin-note-template-name"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="e.g. Biography"
          />
        </FormField>
        <FormField label="Template body (markdown)" htmlFor={bodyId}>
          <Textarea
            id={bodyId}
            data-testid="admin-note-template-body"
            value={newBody}
            onChange={(event) => setNewBody(event.target.value)}
            rows={6}
            placeholder={'## AuthorName\n\n- First point'}
            className="font-mono text-sm"
          />
        </FormField>
        <div>
          <Button type="submit" size="sm" data-testid="admin-note-template-create">
            Add template
          </Button>
        </div>
      </form>
    </div>
  );
}

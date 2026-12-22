import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState, type FormEvent } from 'react';
import type { AdminNoteTypeView } from '@notes/shared';
import { api } from '../../api/client';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { NoteTemplatesPanel } from './NoteTemplatesPanel';

export function AdminNoteTypesPage(): JSX.Element {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-note-types'],
    queryFn: () => api.adminNoteTypes(),
  });

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [templatesOpenId, setTemplatesOpenId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [error, setError] = useState<string | undefined>();

  const invalidate = async (): Promise<void> => {
    setError(undefined);
    await queryClient.invalidateQueries({ queryKey: ['admin-note-types'] });
    await queryClient.invalidateQueries({ queryKey: ['note-types'] });
    await queryClient.invalidateQueries({ queryKey: ['public-feed'] });
  };

  const create = useMutation({
    mutationFn: () =>
      api.createNoteType({
        name: newName,
        description: newDescription.trim() === '' ? undefined : newDescription,
      }),
    onSuccess: async () => {
      setNewName('');
      setNewDescription('');
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not create note type'),
  });

  const update = useMutation({
    mutationFn: (id: number) =>
      api.updateNoteType(id, {
        name: editName,
        description: editDescription,
      }),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not update note type'),
  });

  const remove = useMutation({
    mutationFn: api.deleteNoteType,
    onSuccess: async () => {
      setSelectedId(null);
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not delete note type'),
  });

  function startEdit(noteType: AdminNoteTypeView): void {
    if (noteType.locked) {
      return;
    }
    setEditingId(noteType.id);
    setSelectedId(noteType.id);
    setEditName(noteType.name);
    setEditDescription(noteType.description ?? '');
    setError(undefined);
  }

  function handleCreate(event: FormEvent): void {
    event.preventDefault();
    create.mutate();
  }

  return (
    <section data-testid="admin-note-types" className="space-y-6">
      <PageHeader
        title="Note types"
        description="Administrable content kinds for notes. Once any note uses a type (or for the default Standard type), it is locked and cannot be edited or deleted. Templates can be managed on every type, locked or not."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add note type</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name" htmlFor="admin-note-type-name">
              <Input
                id="admin-note-type-name"
                data-testid="admin-note-type-name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Timeline"
              />
            </FormField>
            <FormField label="Description (optional)" htmlFor="admin-note-type-description">
              <Input
                id="admin-note-type-description"
                data-testid="admin-note-type-description"
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="Short guidance for authors"
              />
            </FormField>
            <div className="flex items-end">
              <Button type="submit" data-testid="admin-note-type-create">
                Add note type
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive" data-testid="admin-note-type-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <Loading /> : null}

      <Card className="py-0">
        <Table className="w-full table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[18%]">Name</TableHead>
              <TableHead className="w-[15%]">Slug</TableHead>
              <TableHead className="w-[31%]">Description</TableHead>
              <TableHead className="w-[16%]">Templates</TableHead>
              <TableHead className="w-[20%]">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((noteType) => {
              const isEditing = editingId === noteType.id;
              const isSelected = selectedId === noteType.id;
              const templatesOpen = templatesOpenId === noteType.id;
              // Present on every row, in view and edit mode alike: templates are
              // not covered by the note type's lock.
              const templatesCell = (
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <Button
                    type="button"
                    size="sm"
                    variant={templatesOpen ? 'secondary' : 'outline'}
                    aria-expanded={templatesOpen}
                    data-testid="admin-note-type-templates-toggle"
                    data-template-count={noteType.templateCount}
                    onClick={() => setTemplatesOpenId(templatesOpen ? null : noteType.id)}
                  >
                    Templates ({noteType.templateCount})
                  </Button>
                </TableCell>
              );
              return (
                <Fragment key={noteType.id}>
                <TableRow
                  data-testid="admin-note-type-row"
                  data-note-type-name={noteType.name}
                  data-note-type-slug={noteType.slug}
                  data-locked={noteType.locked ? 'true' : 'false'}
                  data-selected={isSelected ? 'true' : undefined}
                  onClick={() => {
                    if (!isEditing && !noteType.locked) {
                      setSelectedId((prev) => (prev === noteType.id ? null : noteType.id));
                    }
                  }}
                  className={`group ${
                    isSelected ? 'bg-accent/50' : noteType.locked ? '' : 'cursor-pointer'
                  }`}
                >
                  {isEditing ? (
                    <>
                      <TableCell>
                        <Input
                          aria-label="Edit note type name"
                          data-testid="admin-note-type-edit-name"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                        />
                      </TableCell>
                      <TableCell className="truncate font-mono text-xs text-muted-foreground">
                        {noteType.slug}
                      </TableCell>
                      <TableCell>
                        <Input
                          aria-label="Edit note type description"
                          data-testid="admin-note-type-edit-description"
                          value={editDescription}
                          onChange={(event) => setEditDescription(event.target.value)}
                        />
                      </TableCell>
                      {templatesCell}
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            data-testid="admin-note-type-edit-save"
                            onClick={() => update.mutate(noteType.id)}
                          >
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            data-testid="admin-note-type-edit-cancel"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell className="truncate font-medium">{noteType.name}</TableCell>
                      <TableCell className="truncate font-mono text-xs text-muted-foreground">
                        {noteType.slug}
                      </TableCell>
                      <TableCell className="truncate text-sm text-muted-foreground">
                        {noteType.description ?? '—'}
                      </TableCell>
                      {templatesCell}
                      <TableCell className="relative">
                        <div className="flex items-center gap-2">
                          {noteType.locked ? (
                            <Badge variant="secondary" data-testid="admin-note-type-locked">
                              Locked
                            </Badge>
                          ) : (
                            <Badge variant="outline" data-testid="admin-note-type-unlocked">
                              Unused
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {noteType.totalNoteCount} {noteType.totalNoteCount === 1 ? 'note' : 'notes'}
                          </span>
                        </div>

                        {!noteType.locked ? (
                          <div
                            onClick={(event) => event.stopPropagation()}
                            className={`absolute inset-y-0 right-2 flex items-center gap-1.5 bg-gradient-to-l from-card via-card to-transparent pl-6 transition-opacity duration-150 ${
                              isSelected
                                ? 'pointer-events-auto opacity-100'
                                : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100'
                            }`}
                          >
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              data-testid="admin-note-type-edit"
                              onClick={() => startEdit(noteType)}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              data-testid="admin-note-type-delete"
                              onClick={() => remove.mutate(noteType.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        ) : null}
                      </TableCell>
                    </>
                  )}
                </TableRow>
                {templatesOpen ? (
                  <TableRow data-testid="admin-note-type-templates-row" className="hover:bg-transparent">
                    <TableCell colSpan={5} className="bg-muted/30 whitespace-normal">
                      <NoteTemplatesPanel noteType={noteType} />
                    </TableCell>
                  </TableRow>
                ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

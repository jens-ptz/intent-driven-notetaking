import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { CategoryView } from '@notes/shared';
import { api } from '../../api/client';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function AdminCategoriesPage(): JSX.Element {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.adminCategories(),
  });

  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [error, setError] = useState<string | undefined>();

  const invalidate = async (): Promise<void> => {
    setError(undefined);
    await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    await queryClient.invalidateQueries({ queryKey: ['categories'] });
    await queryClient.invalidateQueries({ queryKey: ['public-feed'] });
  };

  const create = useMutation({
    mutationFn: () =>
      api.createCategory({
        name: newName,
        description: newDescription.trim() === '' ? undefined : newDescription,
      }),
    onSuccess: async () => {
      setNewName('');
      setNewDescription('');
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not create category'),
  });

  const update = useMutation({
    mutationFn: (id: number) =>
      api.updateCategory(id, {
        name: editName,
        description: editDescription,
      }),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not update category'),
  });

  const remove = useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: invalidate,
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not delete category'),
  });

  function startEdit(category: CategoryView): void {
    setEditingId(category.id);
    setEditName(category.name);
    setEditDescription(category.description ?? '');
    setError(undefined);
  }

  function handleCreate(event: FormEvent): void {
    event.preventDefault();
    create.mutate();
  }

  return (
    <section data-testid="admin-categories" className="space-y-6">
      <PageHeader
        title="Categories"
        description="Curated domain categories that authors can assign to notes."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
            <FormField label="Name" htmlFor="admin-category-name">
              <Input
                id="admin-category-name"
                data-testid="admin-category-name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Epistemology"
              />
            </FormField>
            <FormField label="Description (optional)" htmlFor="admin-category-description">
              <Input
                id="admin-category-description"
                data-testid="admin-category-description"
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="Short scope of the category"
              />
            </FormField>
            <div className="flex items-end">
              <Button type="submit" data-testid="admin-category-create" disabled={create.isPending}>
                Create category
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive" data-testid="admin-category-error">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? <Loading /> : null}

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((category) => (
              <TableRow
                key={category.id}
                data-testid="category-row"
                data-category-name={category.name}
              >
                {editingId === category.id ? (
                  <>
                    <TableCell>
                      <Input
                        data-testid="category-edit-name"
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{category.slug}</TableCell>
                    <TableCell>
                      <Input
                        data-testid="category-edit-description"
                        value={editDescription}
                        onChange={(event) => setEditDescription(event.target.value)}
                      />
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button
                        type="button"
                        size="sm"
                        data-testid="category-edit-save"
                        onClick={() => update.mutate(category.id)}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="category-edit-cancel"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell className="font-medium" data-testid="category-row-name">
                      {category.name}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground" data-testid="category-row-slug">
                      {category.slug}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground" data-testid="category-row-description">
                      {category.description ?? '—'}
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="category-edit"
                        onClick={() => startEdit(category)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        data-testid="category-delete"
                        onClick={() => remove.mutate(category.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

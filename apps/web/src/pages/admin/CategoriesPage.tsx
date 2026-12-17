import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import type { CategoryGroup, CategoryView } from '@notes/shared';
import { api } from '../../api/client';
import { CATEGORY_GROUPS, CATEGORY_GROUP_LABELS } from '@/lib/category-groups';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
  const [newGroup, setNewGroup] = useState<CategoryGroup>('SUBJECTS');
  const [newDescription, setNewDescription] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editGroup, setEditGroup] = useState<CategoryGroup>('SUBJECTS');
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
        group: newGroup,
        description: newDescription.trim() === '' ? undefined : newDescription,
      }),
    onSuccess: async () => {
      setNewName('');
      setNewGroup('SUBJECTS');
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
        group: editGroup,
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
    onSuccess: async () => {
      setSelectedId(null);
      await invalidate();
    },
    onError: (caught: unknown) =>
      setError(caught instanceof Error ? caught.message : 'Could not delete category'),
  });

  function startEdit(category: CategoryView): void {
    setEditingId(category.id);
    setSelectedId(category.id);
    setEditName(category.name);
    setEditGroup(category.group);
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
        description="Curated domain categories grouped into Subjects, Regions and Periods. Hover or click a row to edit or delete."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add category</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-4">
            <FormField label="Name" htmlFor="admin-category-name">
              <Input
                id="admin-category-name"
                data-testid="admin-category-name"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Epistemology"
              />
            </FormField>
            <FormField label="Group" htmlFor="admin-category-group">
              <select
                id="admin-category-group"
                data-testid="admin-category-group"
                value={newGroup}
                onChange={(event) => setNewGroup(event.target.value as CategoryGroup)}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {CATEGORY_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {CATEGORY_GROUP_LABELS[group]}
                  </option>
                ))}
              </select>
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

      <Card className="overflow-hidden py-0">
        <Table className="w-full table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[24%]">Name</TableHead>
              <TableHead className="w-[14%]">Group</TableHead>
              <TableHead className="w-[22%]">Slug</TableHead>
              <TableHead className="w-[40%]">Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((category) => {
              const isEditing = editingId === category.id;
              const isSelected = selectedId === category.id;
              return (
                <TableRow
                  key={category.id}
                  data-testid="category-row"
                  data-category-name={category.name}
                  data-state={isSelected ? 'selected' : undefined}
                  onClick={() => {
                    if (!isEditing) {
                      setSelectedId((prev) => (prev === category.id ? null : category.id));
                    }
                  }}
                  className="group cursor-pointer"
                >
                  {isEditing ? (
                    <>
                      <TableCell className="whitespace-normal">
                        <Input
                          data-testid="category-edit-name"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                        />
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <select
                          data-testid="category-edit-group"
                          value={editGroup}
                          onChange={(event) => setEditGroup(event.target.value as CategoryGroup)}
                          className="flex h-9 w-full rounded-md border border-input bg-card px-2 py-1 text-sm shadow-xs"
                        >
                          {CATEGORY_GROUPS.map((group) => (
                            <option key={group} value={group}>
                              {CATEGORY_GROUP_LABELS[group]}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                      <TableCell className="truncate text-xs text-muted-foreground">
                        {category.slug}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <div className="flex items-center gap-2">
                          <Input
                            data-testid="category-edit-description"
                            value={editDescription}
                            onChange={(event) => setEditDescription(event.target.value)}
                            className="min-w-0 flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            data-testid="category-edit-save"
                            onClick={(event) => {
                              event.stopPropagation();
                              update.mutate(category.id);
                            }}
                          >
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid="category-edit-cancel"
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditingId(null);
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell
                        className="font-medium whitespace-normal break-words"
                        data-testid="category-row-name"
                      >
                        {category.name}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        <Badge variant="outline" data-testid="category-row-group">
                          {CATEGORY_GROUP_LABELS[category.group]}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className="truncate text-xs text-muted-foreground"
                        data-testid="category-row-slug"
                      >
                        {category.slug}
                      </TableCell>
                      <TableCell
                        className="relative whitespace-normal break-words text-sm text-muted-foreground"
                        data-testid="category-row-description"
                      >
                        <span>{category.description ?? '—'}</span>
                        <div
                          className={`absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1.5 rounded-md bg-card/95 py-1 pl-3 shadow-xs backdrop-blur-xs transition-opacity ${
                            isSelected
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
                          }`}
                        >
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid="category-edit"
                            onClick={(event) => {
                              event.stopPropagation();
                              startEdit(category);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            data-testid="category-delete"
                            onClick={(event) => {
                              event.stopPropagation();
                              remove.mutate(category.id);
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

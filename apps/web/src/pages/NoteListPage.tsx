import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { PublicationBadge } from '@/components/PublicationBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function NoteListPage(): JSX.Element {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ['my-notes'], queryFn: () => api.myNotes() });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteNote(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
  });

  async function createDraft(): Promise<void> {
    const created = await api.createNote({ title: 'Untitled note', text: '' });
    await queryClient.invalidateQueries({ queryKey: ['my-notes'] });
    navigate(`/notes/${created.id}/edit`);
  }

  return (
    <section data-testid="note-list" className="space-y-6">
      <PageHeader
        title="My notes"
        action={
          <Button type="button" onClick={createDraft} data-testid="new-note">
            New note
          </Button>
        }
      />
      {isLoading ? <Loading /> : null}
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((note) => (
              <TableRow key={note.id} data-testid="note-row" data-title={note.title}>
                <TableCell className="font-medium">
                  <Link
                    to={`/notes/${note.id}/edit`}
                    data-testid="note-row-title"
                    className="underline-offset-4 hover:underline"
                  >
                    {note.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <PublicationBadge state={note.publicationState} data-testid="note-row-state" />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    data-testid="note-row-delete"
                    onClick={() => remove.mutate(note.id)}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

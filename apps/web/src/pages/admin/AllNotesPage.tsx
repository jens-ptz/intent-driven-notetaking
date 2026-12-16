import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function AdminNotesPage(): JSX.Element {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-notes'], queryFn: () => api.adminNotes() });

  const remove = useMutation({
    mutationFn: api.adminDeleteNote,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      await queryClient.invalidateQueries({ queryKey: ['public-feed'] });
    },
  });

  return (
    <section data-testid="admin-notes" className="space-y-6">
      <PageHeader title="All notes" />
      {isLoading ? <Loading /> : null}
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((note) => (
              <TableRow key={note.id} data-testid="admin-note-row" data-title={note.title}>
                <TableCell className="font-medium">{note.title}</TableCell>
                <TableCell className="text-muted-foreground">by {note.ownerUserName}</TableCell>
                <TableCell>
                  <Badge variant="outline">{note.publicationState.toLowerCase()}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    data-testid="admin-note-delete"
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

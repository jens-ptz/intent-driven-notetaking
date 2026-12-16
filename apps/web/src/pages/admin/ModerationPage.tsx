import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../api/client';
import { FormField } from '@/components/FormField';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function ModerationPage(): JSX.Element {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('Needs more detail');
  const { data, isLoading } = useQuery({
    queryKey: ['moderation'],
    queryFn: () => api.moderationQueue(),
  });

  const invalidate = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['moderation'] });
    await queryClient.invalidateQueries({ queryKey: ['public-feed'] });
  };

  const approve = useMutation({ mutationFn: api.approve, onSuccess: invalidate });
  const reject = useMutation({
    mutationFn: (id: number) => api.reject(id, reason),
    onSuccess: invalidate,
  });

  return (
    <section data-testid="moderation-queue" className="space-y-6">
      <PageHeader title="Moderation queue" />
      {isLoading ? <Loading /> : null}
      {data && data.items.length === 0 ? (
        <p data-testid="queue-empty" className="text-sm text-muted-foreground">
          Nothing awaiting a decision.
        </p>
      ) : null}
      <div className="max-w-sm">
        <FormField label="Rejection reason" htmlFor="reject-reason">
          <Input
            id="reject-reason"
            data-testid="reject-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((note) => (
              <TableRow key={note.id} data-testid="queue-item" data-title={note.title}>
                <TableCell className="font-medium" data-testid="queue-item-title">
                  {note.title}
                </TableCell>
                <TableCell className="text-muted-foreground">by {note.ownerUserName}</TableCell>
                <TableCell className="space-x-2 text-right">
                  <Button
                    type="button"
                    size="sm"
                    data-testid="queue-approve"
                    onClick={() => approve.mutate(note.id)}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid="queue-reject"
                    onClick={() => reject.mutate(note.id)}
                  >
                    Reject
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

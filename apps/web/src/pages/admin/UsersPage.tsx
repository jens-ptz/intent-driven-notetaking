import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function AdminUsersPage(): JSX.Element {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-users'], queryFn: () => api.adminUsers() });

  const invalidate = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    await queryClient.invalidateQueries({ queryKey: ['public-feed'] });
  };

  const ban = useMutation({ mutationFn: api.ban, onSuccess: invalidate });
  const unban = useMutation({ mutationFn: api.unban, onSuccess: invalidate });
  const remove = useMutation({ mutationFn: api.adminDeleteUser, onSuccess: invalidate });

  return (
    <section data-testid="admin-users" className="space-y-6">
      <PageHeader title="Accounts" />
      {isLoading ? <Loading /> : null}
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User name</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.items.map((user) => (
              <TableRow key={user.id} data-testid="user-row" data-user-name={user.userName}>
                <TableCell className="font-medium" data-testid="user-row-name">
                  {user.userName}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={user.banned ? 'destructive' : 'secondary'}
                    data-testid="user-row-state"
                  >
                    {user.banned ? 'banned' : 'active'}
                  </Badge>
                </TableCell>
                <TableCell className="space-x-2 text-right">
                  {user.banned ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="user-unban"
                      onClick={() => unban.mutate(user.id)}
                    >
                      Unban
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      data-testid="user-ban"
                      onClick={() => ban.mutate(user.id)}
                    >
                      Ban
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    data-testid="user-delete"
                    onClick={() => remove.mutate(user.id)}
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

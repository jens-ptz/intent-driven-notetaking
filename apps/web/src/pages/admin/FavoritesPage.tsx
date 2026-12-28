import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Loading } from '@/components/Loading';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNoteDate } from '@/lib/note-summary';

export function AdminFavoritesPage(): JSX.Element {
  const [userFilter, setUserFilter] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-favorites', userFilter],
    queryFn: () => api.adminFavorites(userFilter),
  });

  const items = data?.items ?? [];

  return (
    <section data-testid="admin-favorites" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Favorites" />
        <div className="w-full sm:w-64">
          <label htmlFor="admin-favorites-user-filter" className="sr-only">
            Filter by user name
          </label>
          <Input
            id="admin-favorites-user-filter"
            type="search"
            placeholder="Filter by user name..."
            data-testid="admin-favorites-user-filter"
            value={userFilter}
            onChange={(event) => setUserFilter(event.target.value)}
            className="h-9"
          />
        </div>
      </div>

      {isLoading ? <Loading /> : null}

      {!isLoading && items.length === 0 ? (
        <p data-testid="admin-favorites-empty" className="text-sm text-muted-foreground">
          {userFilter.trim() ? 'No favorites match that user.' : 'No favorites yet.'}
        </p>
      ) : null}

      {items.length > 0 ? (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Note</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Favorited by</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((fav) => (
                <TableRow
                  key={`${fav.userId}:${fav.noteId}`}
                  data-testid="admin-favorite-row"
                  data-note-title={fav.noteTitle}
                  data-user-name={fav.userName}
                >
                  <TableCell className="font-medium">{fav.noteTitle}</TableCell>
                  <TableCell className="text-muted-foreground">by {fav.ownerUserName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{fav.publicationState.toLowerCase()}</Badge>
                  </TableCell>
                  <TableCell>{fav.userName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatNoteDate(fav.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : null}
    </section>
  );
}

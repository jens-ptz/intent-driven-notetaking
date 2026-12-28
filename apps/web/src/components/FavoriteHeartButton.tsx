import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { MouseEvent } from 'react';
import { api } from '../api/client';
import { useSession } from '../session';

export interface FavoriteHeartButtonProps {
  noteId: number;
  isFavorite: boolean;
  className?: string;
}

/**
 * Personal favorite toggle button. Hidden from anonymous visitors; filled red
 * when the current user has favorited the note, outline otherwise.
 */
export function FavoriteHeartButton({
  noteId,
  isFavorite,
  className = '',
}: FavoriteHeartButtonProps): JSX.Element | null {
  const { user } = useSession();
  const queryClient = useQueryClient();

  const toggle = useMutation({
    mutationFn: (next: boolean) => (next ? api.favoriteNote(noteId) : api.unfavoriteNote(noteId)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['public-feed'] }),
        queryClient.invalidateQueries({ queryKey: ['tags'] }),
        queryClient.invalidateQueries({ queryKey: ['note', noteId] }),
        queryClient.invalidateQueries({ queryKey: ['public-note', noteId] }),
        queryClient.invalidateQueries({ queryKey: ['owner-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['category-notes'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-favorites'] }),
      ]);
    },
  });

  if (!user) {
    return null;
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    event.preventDefault();
    event.stopPropagation();
    if (!toggle.isPending) {
      toggle.mutate(!isFavorite);
    }
  }

  const label = isFavorite ? 'Remove from favorites' : 'Add to favorites';

  return (
    <button
      type="button"
      data-testid="favorite-toggle"
      data-favorited={isFavorite ? 'true' : 'false'}
      data-card-no-nav="true"
      aria-pressed={isFavorite}
      aria-label={label}
      title={label}
      disabled={toggle.isPending}
      onClick={handleClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isFavorite
          ? 'text-red-500 hover:text-red-600'
          : 'text-muted-foreground hover:text-red-500'
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill={isFavorite ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
    </button>
  );
}

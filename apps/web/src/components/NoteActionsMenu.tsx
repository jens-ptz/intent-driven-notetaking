import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import type { PublicationState } from '@notes/shared';
import { Button } from '@/components/ui/button';

export interface NoteActionsMenuProps {
  noteTitle: string;
  publicationState: PublicationState;
  triggerTestId?: string;
  busy?: boolean;
  onEdit: () => void;
  onDuplicate?: () => void;
  onRequestPublication: () => void;
  onWithdraw: () => void;
  onDelete: () => void;
}

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center rounded-sm px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50';

/**
 * Accessible three-dot (⋮) popover menu for per-note owner actions.
 * Stops click propagation so triggering or selecting an item inside a
 * clickable Note card never initiates card navigation.
 */
export function NoteActionsMenu({
  noteTitle,
  publicationState,
  triggerTestId = 'note-actions-trigger',
  busy = false,
  onEdit,
  onDuplicate,
  onRequestPublication,
  onWithdraw,
  onDelete,
}: NoteActionsMenuProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        containerRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function stop(event: MouseEvent): void {
    event.stopPropagation();
  }

  function invoke(action: () => void): (event: MouseEvent) => void {
    return (event) => {
      event.stopPropagation();
      setOpen(false);
      action();
    };
  }

  return (
    <div ref={containerRef} data-card-no-nav="true" onClick={stop} className="relative inline-flex">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={busy}
        aria-label={`Actions for ${noteTitle}`}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid={triggerTestId}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="text-muted-foreground hover:text-foreground"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 fill-current">
          <circle cx="8" cy="3" r="1.4" />
          <circle cx="8" cy="8" r="1.4" />
          <circle cx="8" cy="13" r="1.4" />
        </svg>
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label={`Actions for ${noteTitle}`}
          data-testid="note-actions-menu"
          className="absolute right-0 bottom-full z-30 mb-1 min-w-44 rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          <button
            type="button"
            role="menuitem"
            disabled={busy}
            data-testid="note-action-edit"
            onClick={invoke(onEdit)}
            className={MENU_ITEM_CLASS}
          >
            Edit
          </button>

          {onDuplicate ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              data-testid="note-action-duplicate"
              onClick={invoke(onDuplicate)}
              className={MENU_ITEM_CLASS}
            >
              Duplicate
            </button>
          ) : null}

          {publicationState === 'PRIVATE' ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              data-testid="note-action-request-publication"
              onClick={invoke(onRequestPublication)}
              className={MENU_ITEM_CLASS}
            >
              Request publication
            </button>
          ) : null}

          {publicationState === 'PUBLISHED' ? (
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              data-testid="note-action-withdraw"
              onClick={invoke(onWithdraw)}
              className={MENU_ITEM_CLASS}
            >
              Withdraw
            </button>
          ) : null}

          <div role="separator" className="my-1 h-px bg-border" />

          <button
            type="button"
            role="menuitem"
            disabled={busy}
            data-testid="note-action-delete"
            onClick={invoke(onDelete)}
            className={`${MENU_ITEM_CLASS} text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive`}
          >
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}

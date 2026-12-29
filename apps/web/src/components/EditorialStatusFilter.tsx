import { useEffect, useRef, useState } from 'react';
import type { EditorialStatus } from '@notes/shared';
import {
  EDITORIAL_STATUS_LABELS,
  EDITORIAL_STATUS_SLUGS,
  EDITORIAL_STATUSES,
  isAllEditorialStatuses,
  isNotDoneEditorialStatuses,
  NOT_DONE_EDITORIAL_STATUSES,
} from '@/lib/editorial-status';

export interface EditorialStatusFilterProps {
  selected: readonly EditorialStatus[];
  counts: Readonly<Record<EditorialStatus, number>>;
  onChange: (next: EditorialStatus[]) => void;
}

function summarizeSelection(selected: readonly EditorialStatus[]): string {
  if (selected.length === 0) {
    return 'None';
  }
  if (isAllEditorialStatuses(selected)) {
    return 'All';
  }
  if (isNotDoneEditorialStatuses(selected)) {
    return 'Not done';
  }
  if (selected.length === 1 && selected[0]) {
    return EDITORIAL_STATUS_LABELS[selected[0]];
  }
  return `${selected.length}/${EDITORIAL_STATUSES.length}`;
}

/**
 * Collapsible multi-checkbox filter for Editorial Status in the `/notes` toolbar.
 * Offers All, None, and Not done quick actions plus a per-row `only` shortcut.
 */
export function EditorialStatusFilter({
  selected,
  counts,
  onChange,
}: EditorialStatusFilterProps): JSX.Element {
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
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectedSet = new Set(selected);
  const isFiltered = !isAllEditorialStatuses(selected);

  function toggleStatus(status: EditorialStatus): void {
    const next = selectedSet.has(status)
      ? selected.filter((item) => item !== status)
      : EDITORIAL_STATUSES.filter((item) => item === status || selectedSet.has(item));
    onChange(next);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Filter by editorial status"
        data-testid="my-notes-status-filter"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-9 items-center gap-2 rounded-md border px-2.5 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${
          isFiltered
            ? 'border-primary/60 bg-accent/60 text-foreground'
            : 'border-input bg-card text-foreground hover:bg-accent/50'
        }`}
      >
        <span className="text-muted-foreground">Status</span>
        <span className="font-medium">{summarizeSelection(selected)}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="4 6 8 10 12 6" />
        </svg>
      </button>

      {open ? (
        <div
          data-testid="my-notes-status-menu"
          className="absolute right-0 z-40 mt-1.5 w-64 rounded-md border bg-popover p-2 text-popover-foreground shadow-md"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b pb-2">
            <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Editorial status
            </span>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                data-testid="status-filter-all"
                onClick={() => onChange([...EDITORIAL_STATUSES])}
                className="font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                All
              </button>
              <button
                type="button"
                data-testid="status-filter-none"
                onClick={() => onChange([])}
                className="font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                None
              </button>
              <button
                type="button"
                data-testid="status-filter-not-done"
                onClick={() => onChange([...NOT_DONE_EDITORIAL_STATUSES])}
                className="font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Not done
              </button>
            </div>
          </div>

          <ul className="space-y-1">
            {EDITORIAL_STATUSES.map((status) => {
              const slug = EDITORIAL_STATUS_SLUGS[status];
              const checked = selectedSet.has(status);
              return (
                <li
                  key={status}
                  data-testid={`status-filter-option-${slug}`}
                  className="group flex items-center justify-between gap-2 rounded-sm px-1.5 py-1 text-sm hover:bg-accent/70"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      data-testid={`status-filter-checkbox-${slug}`}
                      checked={checked}
                      onChange={() => toggleStatus(status)}
                      className="h-3.5 w-3.5 rounded border-input accent-primary"
                    />
                    <span className="truncate">{EDITORIAL_STATUS_LABELS[status]}</span>
                  </label>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      data-testid={`status-filter-count-${slug}`}
                      className="text-xs text-muted-foreground tabular-nums"
                    >
                      {counts[status] ?? 0}
                    </span>
                    <button
                      type="button"
                      data-testid={`status-filter-only-${slug}`}
                      onClick={() => onChange([status])}
                      className="rounded px-1 text-xs font-medium text-muted-foreground opacity-80 transition-opacity hover:bg-background hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      only
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

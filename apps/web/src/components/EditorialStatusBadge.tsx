import type { EditorialStatus } from '@notes/shared';
import { Badge } from '@/components/ui/badge';
import { EDITORIAL_STATUS_LABELS, EDITORIAL_STATUS_SLUGS } from '@/lib/editorial-status';

const STATUS_STYLE: Record<EditorialStatus, string> = {
  DRAFT: 'border-slate-400/50 bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200',
  IN_PROGRESS:
    'border-sky-500/40 bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  IN_REVIEW:
    'border-violet-500/40 bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200',
  NEEDS_REVIEW:
    'border-amber-500/50 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  DONE: 'border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
};

/**
 * Displays a Note's Editorial Status. Pass `hideWhenDone` on card previews so
 * finished Notes stay visually quiet while unfinished work stands out.
 */
export function EditorialStatusBadge({
  status,
  hideWhenDone = false,
  className,
  ...props
}: {
  status: EditorialStatus;
  hideWhenDone?: boolean;
} & Omit<React.ComponentProps<typeof Badge>, 'children' | 'variant'>): JSX.Element | null {
  if (hideWhenDone && status === 'DONE') {
    return null;
  }
  return (
    <Badge
      variant="outline"
      data-editorial-status={EDITORIAL_STATUS_SLUGS[status]}
      className={`${STATUS_STYLE[status]} ${className ?? ''}`}
      {...props}
    >
      {EDITORIAL_STATUS_LABELS[status]}
    </Badge>
  );
}

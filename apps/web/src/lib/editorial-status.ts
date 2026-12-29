import type { EditorialStatus } from '@notes/shared';

// Mirrored locally so Vite/Rollup never imports runtime CommonJS from @notes/shared.
export const EDITORIAL_STATUSES: readonly EditorialStatus[] = [
  'DRAFT',
  'IN_PROGRESS',
  'IN_REVIEW',
  'NEEDS_REVIEW',
  'DONE',
];

export const NOT_DONE_EDITORIAL_STATUSES: readonly EditorialStatus[] = [
  'DRAFT',
  'IN_PROGRESS',
  'IN_REVIEW',
  'NEEDS_REVIEW',
];

export const EDITORIAL_STATUS_LABELS: Record<EditorialStatus, string> = {
  DRAFT: 'Draft',
  IN_PROGRESS: 'In progress',
  IN_REVIEW: 'In review',
  NEEDS_REVIEW: 'Needs review',
  DONE: 'Done',
};

export const EDITORIAL_STATUS_SLUGS: Record<EditorialStatus, string> = {
  DRAFT: 'draft',
  IN_PROGRESS: 'in-progress',
  IN_REVIEW: 'in-review',
  NEEDS_REVIEW: 'needs-review',
  DONE: 'done',
};

const TOKEN_TO_STATUS: Record<string, EditorialStatus> = {
  draft: 'DRAFT',
  'in-progress': 'IN_PROGRESS',
  in_progress: 'IN_PROGRESS',
  'in-review': 'IN_REVIEW',
  in_review: 'IN_REVIEW',
  'needs-review': 'NEEDS_REVIEW',
  needs_review: 'NEEDS_REVIEW',
  done: 'DONE',
};

/**
 * Reads active Editorial Status selections from `?status=...`.
 * Missing/empty means all 5 statuses; `none` means 0 statuses.
 */
export function parseStatusParam(searchParams: URLSearchParams): EditorialStatus[] {
  const raw = searchParams.get('status');
  if (raw === null) {
    return [...EDITORIAL_STATUSES];
  }
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === '') {
    return [...EDITORIAL_STATUSES];
  }
  if (trimmed === 'none') {
    return [];
  }
  const found = new Set<EditorialStatus>();
  for (const part of trimmed.split(',')) {
    const mapped = TOKEN_TO_STATUS[part.trim()];
    if (mapped) {
      found.add(mapped);
    }
  }
  if (found.size === 0) {
    return [...EDITORIAL_STATUSES];
  }
  return EDITORIAL_STATUSES.filter((status) => found.has(status));
}

/**
 * Serializes active Editorial Statuses for `?status=...`.
 * Returns `undefined` when all 5 are selected (clean default URL) and `'none'` when 0 are selected.
 */
export function formatStatusParam(selected: readonly EditorialStatus[]): string | undefined {
  const set = new Set(selected);
  if (set.size === 0) {
    return 'none';
  }
  if (EDITORIAL_STATUSES.every((status) => set.has(status))) {
    return undefined;
  }
  return EDITORIAL_STATUSES.filter((status) => set.has(status))
    .map((status) => EDITORIAL_STATUS_SLUGS[status])
    .join(',');
}

export function isAllEditorialStatuses(selected: readonly EditorialStatus[]): boolean {
  const set = new Set(selected);
  return EDITORIAL_STATUSES.every((status) => set.has(status));
}

export function isNotDoneEditorialStatuses(selected: readonly EditorialStatus[]): boolean {
  const set = new Set(selected);
  return (
    set.size === NOT_DONE_EDITORIAL_STATUSES.length &&
    NOT_DONE_EDITORIAL_STATUSES.every((status) => set.has(status))
  );
}

export function matchesEditorialStatus(
  note: { editorialStatus?: EditorialStatus },
  selected: readonly EditorialStatus[],
): boolean {
  if (isAllEditorialStatuses(selected)) {
    return true;
  }
  if (selected.length === 0) {
    return false;
  }
  return note.editorialStatus !== undefined && selected.includes(note.editorialStatus);
}

import type { Universe } from '@/components/Layout';

const MAX_SLUG_LENGTH = 80;

/**
 * Turns a Note title into a lowercase ASCII URL slug (capped at 80 chars).
 */
export function slugifyTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, '');
}

/**
 * Formats a Note path segment as `<id>-<slug>` (or bare `<id>` if title yields
 * an empty slug or is omitted).
 */
export function formatNoteSlug(note: { id: number; title?: string }): string {
  const slug = note.title ? slugifyTitle(note.title) : '';
  return slug ? `${note.id}-${slug}` : String(note.id);
}

/**
 * Parses a positive numeric Note ID from either a bare numeric segment (`42`)
 * or a slugged segment (`42-what-is-beauty`). Returns `undefined` when invalid.
 */
export function parseNoteIdParam(param: string | undefined): number | undefined {
  if (!param) {
    return undefined;
  }
  const match = /^(\d+)(?:-.*)?$/.exec(param);
  if (!match) {
    return undefined;
  }
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

/**
 * Extracts the ordered, deduplicated tag list from `?tags=a,b`.
 */
export function parseTagsParam(searchParams: URLSearchParams): string[] {
  const raw = searchParams.get('tags') ?? '';
  if (!raw.trim()) {
    return [];
  }
  return [
    ...new Set(
      raw
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    ),
  ];
}

function buildSearch(tags?: readonly string[], noteType?: string, status?: string): string {
  const params = new URLSearchParams();
  if (noteType) {
    params.set('noteType', noteType);
  }
  if (status) {
    params.set('status', status);
  }
  if (tags && tags.length > 0) {
    params.set('tags', tags.join(','));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Canonical notes list URL for either universe (`/public/notes` or `/notes`).
 */
export function notesListPath(
  universe: Universe,
  tags: readonly string[] = [],
  noteType?: string,
  status?: string,
): string {
  const base = universe === 'private' ? '/notes' : '/public/notes';
  return `${base}${buildSearch(tags, noteType, universe === 'private' ? status : undefined)}`;
}

/**
 * Canonical Note detail URL with `<id>-<slug>` and optional `?tags=...`.
 */
export function noteDetailPath(
  universe: Universe,
  note: { id: number; title?: string },
  tags: readonly string[] = [],
  status?: string,
): string {
  const base = universe === 'private' ? '/notes' : '/public/notes';
  return `${base}/${formatNoteSlug(note)}${buildSearch(tags, undefined, universe === 'private' ? status : undefined)}`;
}

/**
 * Canonical Private Note editor URL with `<id>-<slug>/edit` and optional `?tags=...`.
 */
export function noteEditPath(
  note: { id: number; title?: string },
  tags: readonly string[] = [],
  status?: string,
): string {
  return `/notes/${formatNoteSlug(note)}/edit${buildSearch(tags, undefined, status)}`;
}

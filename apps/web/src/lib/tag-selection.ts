import { notesListPath, parseTagsParam } from './note-url';

// Mirrored locally so Vite/Rollup never imports runtime CommonJS from @notes/shared.
export const FAVORITE_PSEUDO_TAG = 'favorite';
export const RECENT_PSEUDO_TAG = 'recent';

/**
 * Extracts the ordered, deduplicated tag selection from legacy `/tags/:name?with=a,b`.
 */
export function parseSelectedTags(
  primaryTag: string | undefined,
  searchParams: URLSearchParams,
): string[] {
  if (!primaryTag) {
    return [];
  }
  const extra = (searchParams.get('with') ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return [...new Set([primaryTag, ...extra])];
}

/**
 * Extracts the ordered, deduplicated tag selection from `?tags=a,b`.
 */
export function parsePrivateSelectedTags(searchParams: URLSearchParams): string[] {
  return parseTagsParam(searchParams);
}

/**
 * Builds the canonical public notes URL for a tag selection (`/public/notes?tags=...`).
 */
export function tagCombinationPath(selection: readonly string[], noteType?: string): string {
  return notesListPath('public', selection, noteType);
}

/**
 * Builds the canonical Private notes URL for a tag selection and optional
 * Note Type slug (`/notes` when both are empty).
 */
export function privateNotesPath(selection: readonly string[], noteType?: string): string {
  return notesListPath('private', selection, noteType);
}

/**
 * Filters a list of notes to those carrying every tag in `selected` (AND semantics).
 * Reserved pseudo-tags (`favorite`, `recent`) are evaluated against `isFavorite` / `isRecent`.
 */
export function filterNotesByTags<
  T extends { tags: readonly { name: string }[]; isFavorite?: boolean; isRecent?: boolean },
>(notes: readonly T[], selected: readonly string[]): T[] {
  if (selected.length === 0) {
    return [...notes];
  }
  return notes.filter((note) => {
    const names = new Set(note.tags.map((tag) => tag.name));
    return selected.every((required) => {
      if (required === FAVORITE_PSEUDO_TAG) {
        return note.isFavorite === true;
      }
      if (required === RECENT_PSEUDO_TAG) {
        return note.isRecent === true;
      }
      return names.has(required);
    });
  });
}

/**
 * Sorts notes by most recently viewed first (`lastViewedAt` descending, id descending tie-break).
 */
export function sortNotesByRecent<T extends { id: number; lastViewedAt?: string | null }>(
  notes: readonly T[],
): T[] {
  return [...notes].sort((a, b) => {
    const timeA = a.lastViewedAt ? Date.parse(a.lastViewedAt) : 0;
    const timeB = b.lastViewedAt ? Date.parse(b.lastViewedAt) : 0;
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeB !== timeA) {
      return timeB - timeA;
    }
    return b.id - a.id;
  });
}

/**
 * Computes tags co-occurring on `notes` (excluding already-selected tags),
 * ordered by note count descending then alphabetically.
 */
export function cooccurringTags<T extends { tags: readonly { name: string }[] }>(
  notes: readonly T[],
  selected: readonly string[],
): Array<{ name: string; noteCount: number }> {
  const chosen = new Set(selected);
  const counts = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.tags) {
      if (chosen.has(tag.name)) {
        continue;
      }
      counts.set(tag.name, (counts.get(tag.name) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([name, noteCount]) => ({ name, noteCount }))
    .sort((a, b) => b.noteCount - a.noteCount || a.name.localeCompare(b.name));
}

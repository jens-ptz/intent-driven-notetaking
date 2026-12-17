import type { PublicNoteView } from '@notes/shared';

/**
 * Extracts the ordered, deduplicated tag selection from `/tags/:name?with=a,b`.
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
 * Builds the canonical Tag Page URL for a tag selection (or `/tags` when empty).
 */
export function tagCombinationPath(selection: readonly string[]): string {
  const [first, ...rest] = selection;
  if (!first) {
    return '/tags';
  }
  const base = `/tags/${encodeURIComponent(first)}`;
  if (rest.length === 0) {
    return base;
  }
  return `${base}?with=${rest.map((tag) => encodeURIComponent(tag)).join(',')}`;
}

/**
 * Computes tags co-occurring on `notes` (excluding already-selected tags),
 * ordered by published note count descending then alphabetically.
 */
export function cooccurringTags(
  notes: readonly PublicNoteView[],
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

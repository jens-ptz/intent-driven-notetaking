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
 * Extracts the ordered, deduplicated tag selection from `/notes?tags=a,b`.
 */
export function parsePrivateSelectedTags(searchParams: URLSearchParams): string[] {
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
 * Builds the canonical Private My notes URL for a tag selection and optional
 * Note Type slug (`/notes` when both are empty).
 */
export function privateNotesPath(selection: readonly string[], noteType?: string): string {
  const params = new URLSearchParams();
  if (noteType) {
    params.set('noteType', noteType);
  }
  if (selection.length > 0) {
    params.set('tags', selection.join(','));
  }
  const qs = params.toString();
  return qs ? `/notes?${qs}` : '/notes';
}

/**
 * Filters a list of notes to those carrying every tag in `selected` (AND semantics).
 */
export function filterNotesByTags<T extends { tags: readonly { name: string }[] }>(
  notes: readonly T[],
  selected: readonly string[],
): T[] {
  if (selected.length === 0) {
    return [...notes];
  }
  return notes.filter((note) => {
    const names = new Set(note.tags.map((tag) => tag.name));
    return selected.every((required) => names.has(required));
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

## Context

`apps/web/src/components/Sidebar.tsx` currently renders a `Categories` | `Tags` tablist when `FEATURES.categories` is `true`, and a plain `"Tags"` heading when `FEATURES.categories` is `false` (default). `SidebarTagPanel.tsx` derives `selectedTags` exclusively from `useMatch('/tags/:name')` + `?with=` and queries `['public-feed', 'tags', selectionKey]` to compute co-occurring tags.

When a visitor clicks a note to read it at `/public/notes/:id`, `useMatch('/tags/:name')` becomes `null`, so any tag-driven list in the sidebar would immediately reset unless the active selection is preserved across `/public/notes/:id`.

No backend changes are needed: `GET /api/v1/public/notes` and `GET /api/v1/public/notes?tags=a,b` already return `PublicNoteView` items containing `id`, `title`, `noteType`, `tags`, `publishedAt`, and `updatedAt`.

## Goals / Non-Goals

**Goals:**
- Add a **Notes** tab (`sidebar-tab-notes`, panel `sidebar-panel-notes`) to `Sidebar.tsx`, always rendering `role="tablist"` (`Tags` | `Notes` when Categories are hidden; `Categories` | `Tags` | `Notes` when Categories are enabled).
- Show published **Notes** matching the active **Tag** selection (AND semantics) — or all published **Notes** when no **Tags** are selected — sorted by most recently updated first (`updatedAt ?? publishedAt` descending).
- Preserve the active **Tag** selection across navigation to `/public/notes/:id` (and across reloads via `sessionStorage`), while clearing it when navigating to `/`, `/tags`, or any other route outside `/tags/:name` and `/public/notes/:id`.
- Reuse TanStack Query cache keys (`['public-feed', 'tags', selectionKey]` and `['public-feed', '']`) so switching between **Tags** and **Notes** tabs is instant with zero extra API calls.
- Offer live title filtering (with `Enter` opening the first match), 20-item **Show more** pagination, active-note highlighting (`aria-current="page"`), and mobile drawer close on click.
- Preserve every existing `Browse Sidebar Menu` and `Combine Tag Filters` behavior and `data-testid`.

**Non-Goals:**
- Backend sorting or pagination parameters (client already fetches all pages via `requestAll` and sorts/pages in memory, matching `SidebarTagPanel`).
- Private/My-notes scope or Recent/Favorites switches inside the sidebar (follows the sidebar's existing public-tags scope).
- Changing `PublicNotePage` URL shape (no `?tags=` pollution on `/public/notes/:id`).

## Decisions

### 1. Sidebar Tab Bar & Persistence

- **Tab union**: `type SidebarTab = 'categories' | 'tags' | 'notes';`
- **Visible tabs**:
  - `FEATURES.categories === false` (default): `[['tags', 'Tags'], ['notes', 'Notes']]`
  - `FEATURES.categories === true`: `[['categories', 'Categories'], ['tags', 'Tags'], ['notes', 'Notes']]`
- **Always render `role="tablist"`**: removes the `FEATURES.categories ? <tablist> : <div>Tags</div>` branch so keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`) and ARIA semantics work identically regardless of feature flag.
- **`sessionStorage` (`sidebar-tab`)**: restore `'categories' | 'tags' | 'notes'` (falling back to `'tags'` when Categories are disabled and `'categories'` was stored; defaulting to `'categories'` when Categories are enabled and nothing is stored so existing `Browse Sidebar Menu` scenarios pass unchanged!).
- **Auto-activating `Tags` on `/tags/:name`**:
  - Currently `Sidebar.tsx` runs `useEffect(() => { if (tagMatch) setTab('tags'); }, [tagMatch])`.
  - Subtlety: `useMatch('/tags/:name')` returns a **new object** on every render/navigation, and if a visitor is already on `/tags/stoicism` and clicks the **Notes** tab, `tagMatch` must NOT snap them back to **Tags**!
  - Fix: track the route key (`const tagPathKey = tagMatch ? location.pathname + location.search : null`) and only auto-activate `'tags'` when transitioning **onto** a `/tags/:name` route from a non-tag route (or when `tagPathKey` changes and `tab === 'categories'`), never overriding an explicit click on `'notes'` while staying on the same tag route. Even simpler: switch to `'tags'` when `tagPathKey` becomes non-null *and* the previous `tagPathKey` was `null` (and only if `activeTab === 'categories'` or on initial arrival at `/tags/:name`). Verify existing scenario `"When a visitor opens the tag page of 'stoicism' on a desktop viewport Then the sidebar tags tab is active"` — on cold navigation to `/tags/stoicism`, initial `tab` state checks `tagMatch ? 'tags' : ...`, so it starts on `'tags'` and switching to `'notes'` stays on `'notes'`!

### 2. Active Tag Selection Lifecycle (`sidebar-selected-tags`)

- Lift `selectedTags` resolution into `Sidebar.tsx` (or a small helper in `apps/web/src/lib/tag-selection.ts`):
  - `const tagMatch = useMatch('/tags/:name');`
  - `const publicNoteMatch = useMatch('/public/notes/:id');`
  - `const urlTags = useMemo(() => parseSelectedTags(tagMatch?.params.name, searchParams), [tagMatch?.params.name, searchParams]);`
  - `const [preservedTags, setPreservedTags] = useState<string[]>(readStoredSelectedTags);`
- **Rules**:
  1. When `tagMatch` is active (`urlTags.length > 0`): effective `selectedTags = urlTags`, and sync `urlTags` into `preservedTags` + `sessionStorage` (`'sidebar-selected-tags'`).
  2. When `publicNoteMatch` is active: effective `selectedTags = preservedTags` (kept across clicks from `/tags/:name` → `/public/notes/:id` → another `/public/notes/:id`, and even page reloads on `/public/notes/:id`).
  3. On any other route (`/`, `/tags`, `/categories/*`, `/users/*`, `/notes*`, `/admin/*`): clear `preservedTags` to `[]` and remove `'sidebar-selected-tags'` from `sessionStorage`, so effective `selectedTags = []`.
- **Mutations (`onRemoveTag`, `onClearTags`, `onAddTag`)**:
  - When `tagMatch` is active:
    - `onAddTag(tag)` → `navigate(tagCombinationPath([...selectedTags, tag]))`
    - `onRemoveTag(tag)` → `navigate(tagCombinationPath(selectedTags.filter((t) => t !== tag)))`
    - `onClearTags()` → `navigate('/tags')`
    (100% identical to existing `Combine Tag Filters` behavior!)
  - When `publicNoteMatch` is active:
    - `onRemoveTag(tag)` → update `preservedTags` + `sessionStorage` in place (stays on `/public/notes/:id` while widening the sidebar list immediately!)
    - `onClearTags()` → clear `preservedTags` + `sessionStorage` in place (stays on `/public/notes/:id`, sidebar list switches to all published notes!)
    - `onAddTag(tag)` (if user switches back to **Tags** tab and clicks a tag while on `/public/notes/:id`) → `navigate(tagCombinationPath([...selectedTags, tag]))` (or `[tag]` if empty).

### 3. `SidebarNotesPanel` Component Structure

Create `apps/web/src/components/SidebarNotesPanel.tsx`:
- **Props**:
  - `selectedTags: readonly string[]`
  - `currentNoteId: number | undefined`
  - `onRemoveTag: (tag: string) => void`
  - `onClearTags: () => void`
  - `onNavigate: () => void`
- **Data fetching (cache-aligned)**:
  - `const hasTags = selectedTags.length > 0;`
  - `const selectionKey = selectedTags.join(',');`
  - `const { data, isLoading } = useQuery({ queryKey: hasTags ? ['public-feed', 'tags', selectionKey] : ['public-feed', ''], queryFn: () => (hasTags ? api.publicFeed({ tags: [...selectedTags] }) : api.publicFeed()) });`
- **Sorting, filtering, and paging**:
  - Sort `data?.items ?? []` descending by `Date.parse(note.updatedAt ?? note.publishedAt)` (tie-breaker: `note.id` desc).
  - Live filter input (`id="sidebar-note-filter"`, `data-testid="sidebar-note-filter"`, `placeholder="Filter notes..."`): case-insensitive substring match against `note.title`.
  - Reset `query` and `pages` (`1`) when `selectionKey` changes.
  - When `trimmedQuery` is non-empty, show all filtered matches (no paging cutoff); pressing `Enter` navigates to `/public/notes/${first.id}` and calls `onNavigate()`.
  - Otherwise slice `filtered.slice(0, 20 * pages)` and render `Show more` (`data-testid="sidebar-note-more"`) while `filtered.length > visible.length`.
- **Selected-tags header (when `hasTags`)**:
  - Compact section (`data-testid="sidebar-notes-selected"`) showing removable chips (`data-testid="sidebar-notes-tag-chip"`, `data-tag={tag}`) and `Clear all` (`data-testid="sidebar-notes-clear"`), mirroring `SidebarTagPanel`.
- **Item rendering**:
  - `<ul data-testid="sidebar-note-list">`
  - Each `<li key={note.id} data-testid="sidebar-note-item" data-note-id={note.id} data-title={note.title}>`
  - `<Link to={/public/notes/${note.id}} aria-current={isCurrent ? 'page' : undefined} data-testid="sidebar-note-link" onClick={onNavigate}>`
  - Shows truncated `<span data-testid="sidebar-note-title">{note.title}</span>` and a compact muted meta line `{note.noteType.name} · {formatNoteDate(note.updatedAt ?? note.publishedAt)}`.
  - Highlight active item with `bg-accent font-medium text-accent-foreground`.
- **Empty / no-match states**:
  - `trimmedQuery && filtered.length === 0` → `<p role="status" data-testid="sidebar-note-no-match">No matching notes.</p>`
  - `!isLoading && !trimmedQuery && sorted.length === 0` → `<p role="status" data-testid="sidebar-note-empty">{hasTags ? 'No matching notes.' : 'No published notes yet.'}</p>`

## Risks / Trade-offs

- **3 tabs in a `w-64` (256px) sidebar when `FEATURES.categories = true`**: `"Categories"`, `"Tags"`, and `"Notes"` fit comfortably in 256px if tab button horizontal padding is compact (`px-2 py-2 text-xs` or `text-sm` with `px-2`). Verify no text wrapping or overflow in both 2-tab and 3-tab layouts during apply.
- **Query key coupling with `PublicFeedPage`**: `PublicFeedPage` uses `['public-feed', noteType]` where `noteType` defaults to `''`, so `['public-feed', '']` hits the exact same cache entry as the unfiltered Public Feed. If `PublicFeedPage` ever adds extra parameters to its default key, `SidebarNotesPanel` still works cleanly as an independent cache entry.
- **Updating `SidebarPage.activeTab()` in acceptance tests**: `acceptance-tests/support/pages/index.js` currently returns `tagsSelected === 'true' ? 'tags' : 'categories'`. Update it to also check `sidebar-tab-notes` (`aria-selected === 'true'`) so it works cleanly for all three tabs.

## Open Questions

None — persistence of tag selection across `/public/notes/:id` and unfiltered default (all published notes, most recently updated first, with filter and Show more) were confirmed with the user.

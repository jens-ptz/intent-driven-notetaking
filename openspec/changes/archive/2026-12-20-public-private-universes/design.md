## Context

`apps/web/src/components/Layout.tsx` currently renders `Public feed`, `Tags`, and (when signed in) `My notes` in the dark violet header (`--header`). `Sidebar.tsx` (`SidebarTagPanel` + `SidebarNotesPanel`) always queries public endpoints (`api.publicTags()` and `api.publicFeed(...)`) regardless of whether the user is browsing the **Public Feed** or working in **My notes**.

Meanwhile, `GET /api/v1/notes` (`api.myNotes()`) already returns every live **Note** owned by the signed-in user (private, pending, and published) along with each note's `tags`, `noteType`, `publicationState`, `abstract`, `text`, and `updatedAt`. Therefore, implementing a full **Public / Private** universe switch across the header, sidebar, and `/notes` filtering requires **zero backend or database changes**.

## Goals / Non-Goals

**Goals:**
- Remove the `Public feed` and `Tags` links from the top header (keep `/tags` directly accessible as a route).
- Replace the `My notes` link (when signed in) with an accessible segmented **`Public | Private`** universe switch (`data-testid="universe-switch"`, `universe-public`, `universe-private`).
- Distinguish the active universe visually via the header color: dark violet (`--header`) in **Public** (`data-universe="public"`) and deep emerald/teal (`--header-private`) in **Private** (`data-universe="private"`), in both light and dark modes.
- Derive the active universe from the current route (`/notes*` → `private`, public routes → `public`, `/admin*` → preserve last active universe), defaulting to `public` when signed out.
- Scope the **Sidebar Menu** (`Tags` and `Notes` tabs) to the active universe:
  - **Public**: unchanged (public tags, published notes linking to `/public/notes/:id`, tag chips linking to `/tags/:name?with=...`).
  - **Private**: shows **only** the signed-in user's own tags (across her private, pending, and published notes) and **only** her own notes (linking to `/notes/:id` with compact publication-state + note-type + updated-date metadata).
- Support multi-tag AND filtering in Private mode via `/notes?tags=a,b` (combinable with `?noteType=<slug>`) and preserve private tag selection in `sessionStorage` (`sidebar-private-selected-tags`) across `/notes/:id` and `/notes/:id/edit`, completely isolated from public `sidebar-selected-tags`.
- Route tag chips inside `NoteListPage` and `NoteDetailPage` to `/notes?tags=<tag>` so clicking a tag in the Private universe keeps the user in the Private universe.

**Non-Goals:**
- No new backend endpoints (`GET /api/v1/notes/tags` is not needed since `requestAll('/notes')` is already cached in `['my-notes', '']`).
- No Friends / Shared third universe yet.
- No changes to admin routes (`/admin/*`) or `FEATURES.categories` (when `FEATURES.categories` is `true`, Categories remains a public-only tab and is hidden in the Private universe sidebar).

## Decisions

### 1. Universe Resolution & Header Switch (`Layout.tsx` + `styles.css`)

- Define `export type Universe = 'public' | 'private';` (e.g. in `apps/web/src/lib/universe.ts` or exported from `Layout.tsx`).
- **Route derivation** using `useLocation().pathname`:
  - `pathname === '/notes' || pathname.startsWith('/notes/')` → `'private'` (when `user` is signed in).
  - `pathname.startsWith('/admin/')` → preserve `lastUniverse` from `sessionStorage` (`'active-universe'`, default `'public'`).
  - Any other route (`/`, `/tags*`, `/public/*`, `/users/*`, `/categories*`, `/login`, `/register`) → `'public'`.
  - When `!user`, effective universe is always `'public'`.
- **Header color tokens** in `apps/web/src/styles.css` (same token in `:root` and `.dark` so both headers stay rich and consistent in light and dark modes, matching the dark-violet header convention):
  - `--header: oklch(0.32 0.12 302);` (existing dark violet — Public)
  - `--header-private: oklch(0.32 0.09 165);` (deep emerald/teal — Private)
  - Register `--color-header-private: var(--header-private);` in `@theme inline`.
- **Header markup** (`<header data-testid="app-header" data-universe={universe} className={universe === 'private' ? 'border-header-private/80 bg-header-private ...' : 'border-header/80 bg-header ...'}>`):
  - Hamburger toggle button (unchanged)
  - Brand link `<Link to={universe === 'private' ? '/notes' : '/'}>Notes</Link>`
  - Remove `<NavLink to="/">Public feed</NavLink>` and `<NavLink to="/tags" data-testid="nav-tags">Tags</NavLink>`
  - Keep `FEATURES.categories` link only when `FEATURES.categories && universe === 'public'`
  - When `user` is signed in, render the segmented switch instead of `My notes`:
    ```tsx
    <div
      role="group"
      aria-label="Universe"
      data-testid="universe-switch"
      className="inline-flex items-center rounded-md border border-white/25 bg-black/15 p-0.5"
    >
      <button
        type="button"
        aria-pressed={universe === 'public'}
        data-testid="universe-public"
        onClick={() => switchUniverse('public')}
        className={...}
      >
        Public
      </button>
      <button
        type="button"
        aria-pressed={universe === 'private'}
        data-testid="universe-private"
        onClick={() => switchUniverse('private')}
        className={...}
      >
        Private
      </button>
    </div>
    ```
  - `switchUniverse('public')` navigates to `'/'`; `switchUniverse('private')` navigates to `'/notes'`.
  - `signOut()` resets `'active-universe'` and `'sidebar-private-selected-tags'` in `sessionStorage`, navigates to `'/'`, and refreshes session.

### 2. Private Tag Helpers (`apps/web/src/lib/tag-selection.ts`)

Extend `tag-selection.ts` with pure, reusable functions (using `import type` only):
- `parsePrivateSelectedTags(searchParams: URLSearchParams): string[]`: parses `?tags=a,b` (trimmed, deduplicated, order-preserving).
- `privateNotesPath(tags: readonly string[], noteType?: string): string`: builds `/notes` with optional `noteType` and `tags` query params.
- `filterNotesByTags<T extends { tags: readonly { name: string }[] }>(notes: readonly T[], selected: readonly string[]): T[]`: returns notes carrying **all** selected tags (AND semantics).
- `cooccurringTags<T extends { tags: readonly { name: string }[] }>(notes: readonly T[], selected: readonly string[])`: generalize existing `cooccurringTags` parameter type from `PublicNoteView` to `{ tags: readonly { name: string }[] }` so it works identically for both `PublicNoteView` and `NoteView` (and when `selected` is `[]`, it computes all tags with counts across `notes` sorted by count desc then name asc!).

### 3. Universe-Aware Sidebar (`Sidebar.tsx`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`)

- Pass `universe: Universe` from `Layout.tsx` into `Sidebar.tsx`.
- **Visible tabs in `Sidebar.tsx`**:
  - `universe === 'public' && FEATURES.categories`: `['categories', 'tags', 'notes']`
  - Otherwise (`universe === 'private'` OR `!FEATURES.categories`): `['tags', 'notes']` (Categories are public-only; if `activeTab === 'categories'` when entering Private, fall back cleanly to `'tags'`).
- **Isolated Public vs. Private tag selection**:
  - Public: `urlTags` from `/tags/:name?with=...`, preserved across `/public/notes/:id` in `sessionStorage` `'sidebar-selected-tags'`, cleared on other routes.
  - Private: `privateUrlTags` from `/notes?tags=...`, preserved across `/notes/:id` and `/notes/:id/edit` in `sessionStorage` `'sidebar-private-selected-tags'`, cleared when navigating to `/notes` without `?tags=` or leaving `/notes*` (or signing out).
  - Current note highlight: `currentNoteId` is `publicNoteMatch.params.id` in Public universe, or `ownerNoteMatch.params.id` (matching both `/notes/:id` and `/notes/:id/edit`) in Private universe.
- **`SidebarTagPanel.tsx` (`universe` prop)**:
  - In `public` universe: unchanged (`api.publicTags()` when unfiltered, `api.publicFeed({ tags })` when filtered).
  - In `private` universe: queries `['my-notes', '']` → `api.myNotes()` (same cache entry as unfiltered `NoteListPage`!), filters by `selectedTags` via `filterNotesByTags`, and runs `cooccurringTags(matched, selectedTags)`.
  - Clicking a tag in `private` universe always calls `onAddTag(tag.name)` → navigates to `privateNotesPath([...selectedTags, tag.name], currentNoteType)`.
- **`SidebarNotesPanel.tsx` (`universe` prop)**:
  - In `public` universe: unchanged (`api.publicFeed`, links to `/public/notes/:id`, metadata `{note.noteType.name} · {date}`).
  - In `private` universe: queries `['my-notes', '']` → `api.myNotes()`, filters by `selectedTags` via `filterNotesByTags`, sorts by `updatedAt` desc, links to `/notes/:id`, and displays compact metadata `{STATE_LABEL[note.publicationState]} · {note.noteType.name} · {date}` (so the owner can distinguish private / pending / published right in the sidebar!).

### 4. Private Tag Filtering in `NoteListPage` and `NoteDetailPage`

- Add optional `getTagHref?: (tagName: string) => string` to `TagList.tsx` (default `(name) => `/tags/${encodeURIComponent(name)}``) and pass it through `NoteCardList.tsx`.
- In `NoteListPage.tsx`:
  - Parse `selectedTags = parsePrivateSelectedTags(searchParams)` alongside `noteType = searchParams.get('noteType') ?? ''`.
  - Filter `data.items` client-side by `filterNotesByTags(data.items, selectedTags)`.
  - When `selectedTags.length > 0`, render a compact active tag-filter strip above the list (removable chips + `Clear` button) and adapt empty-state text (`"No notes match the current filters."`).
  - Pass `getTagHref={(name) => privateNotesPath([name], noteType || undefined)}` to `NoteCardList`.
- In `NoteDetailPage.tsx`:
  - Pass `getTagHref={(name) => privateNotesPath([name])}` to `<TagList>` in the card footer so clicking a tag on `/notes/:id` stays in the Private universe.

### 5. Acceptance Suite Alignment

- `PublicFeedPage.openTagIndexFromNavigation()` in `acceptance-tests/support/pages/index.js`: since the header `Tags` button is intentionally removed, navigate directly to `/tags` (`await this.goto('/tags')`) so the 3 existing `Read Tag Index` scenarios verify `/tags` cleanly.
- `NoteListPage.isOffered()`, `authentication.steps.js` (`Then('she is signed in')`), and `web-client.steps.js` (`Signing out returns to the public feed`): check `data-testid="universe-private"` (the Private button in the header universe switch) instead of the removed `nav-my-notes`.
- Add `Header` / universe helper methods on `BasePage` or a `HeaderPage` helper (`universe()`, `switchToPublic()`, `switchToPrivate()`, `hasPublicFeedLink()`, `hasTagsLink()`, `hasUniverseSwitch()`).

## Risks / Trade-offs

- **Client-side private tag filtering**: `api.myNotes()` uses `requestAll` (fetches all pages of the user's own notes). For a personal notetaking app with dozens to low-thousands of notes, filtering and computing tag counts client-side is instant (0ms) and avoids adding a new `/notes/tags` API endpoint. If an owner ever accumulates tens of thousands of notes, `GET /api/v1/notes?tags=...` and `GET /api/v1/notes/tags` can be added later without changing the UI or URL contract.
- **Note Type filter vs. Sidebar in Private mode**: `NoteListPage` fetches `['my-notes', noteType]` while `Sidebar` fetches `['my-notes', '']` (so the sidebar always reflects all of the user's own tags and notes even when `NoteListPage` is narrowed by a Note Type dropdown). When `noteType` is `''` (the common default), both share the exact same TanStack Query cache entry (`['my-notes', '']`).

## Open Questions

None — header color coding per universe (dark violet for Public, deep emerald/teal for Private) and replacing `My notes` with the `Public | Private` switch were confirmed with the user.

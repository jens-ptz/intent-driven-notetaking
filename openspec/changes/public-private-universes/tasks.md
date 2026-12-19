## 1. Universe styling and shared tag-selection helpers

- [x] 1.1 Add `--header-private: oklch(0.32 0.09 165)` (light and dark modes) and `--color-header-private: var(--header-private)` in `apps/web/src/styles.css`.
- [x] 1.2 Extend `apps/web/src/lib/tag-selection.ts` with `parsePrivateSelectedTags(searchParams)`, `privateNotesPath(tags, noteType?)`, `filterNotesByTags(notes, selected)`, and generalize `cooccurringTags` to accept `{ tags: readonly { name: string }[] }` (usable for both `PublicNoteView` and `NoteView`).
- [x] 1.3 Add optional `getTagHref?: (tagName: string) => string` to `apps/web/src/components/TagList.tsx` (defaulting to `/tags/${encodeURIComponent(name)}`) and pass it through `apps/web/src/components/NoteCardList.tsx`.

## 2. Header Public / Private universe switch

- [x] 2.1 Update `apps/web/src/components/Layout.tsx` to:
  - Derive the active `universe: 'public' | 'private'` from the session and current route (`/notes*` → `'private'`, `/admin*` → preserved last universe from `sessionStorage` `'active-universe'`, public routes / signed-out → `'public'`).
  - Remove the **Public feed**, **Tags**, and standalone **My notes** header links.
  - Render the segmented **`Public | Private`** switch (`data-testid="universe-switch"`, `universe-public`, `universe-private`) when signed in, switching between `/` and `/notes`.
  - Apply `data-testid="app-header"` and `data-universe={universe}` with `--header` (dark violet, Public) vs. `--header-private` (deep emerald/teal, Private), route the brand logo to `/notes` in Private mode and `/` in Public mode, clear private universe state on sign-out, and pass `universe` to `<Sidebar>`.

## 3. Universe-scoped Sidebar, NoteListPage, and NoteDetailPage

- [x] 3.1 Update `apps/web/src/components/Sidebar.tsx` to accept `universe: 'public' | 'private'`, hide the `Categories` tab in Private mode, keep separate persisted tag selections (`sidebar-selected-tags` for Public, `sidebar-private-selected-tags` for Private across `/notes/:id` and `/notes/:id/edit`), highlight the current note on `/notes/:id` and `/notes/:id/edit` in Private mode, and wire universe-aware add/remove/clear tag handlers.
- [x] 3.2 Update `apps/web/src/components/SidebarTagPanel.tsx` to accept `universe`, querying `['my-notes', '']` (`api.myNotes()`) in Private mode and computing owner-only tags and co-occurring tags via `filterNotesByTags` + `cooccurringTags`.
- [x] 3.3 Update `apps/web/src/components/SidebarNotesPanel.tsx` to accept `universe`, querying `['my-notes', '']` (`api.myNotes()`) in Private mode, linking items to `/notes/:id`, and displaying compact publication-state + note-type + updated-date metadata.
- [x] 3.4 Update `apps/web/src/pages/NoteListPage.tsx` to parse `?tags=a,b` alongside `?noteType=<slug>`, filter displayed notes by `selectedTags`, display an active tag-filter chip bar when tags are selected, and pass `getTagHref={(name) => privateNotesPath([name], noteType || undefined)}` to `NoteCardList`.
- [x] 3.5 Update `apps/web/src/pages/NoteDetailPage.tsx` to pass `getTagHref={(name) => privateNotesPath([name])}` to `<TagList>` so clicking a tag chip stays inside the Private universe.

## 4. Build, Acceptance Suite, and validation

- [x] 4.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [x] 4.2 Update `acceptance-tests/support/pages/index.js` (`PublicFeedPage.openTagIndexFromNavigation` → `/tags`, `NoteListPage.isOffered` → `universe-private`, add header universe helpers and `SidebarPage.followPrivateNote`), update `authentication.steps.js` / `web-client.steps.js` checks from `nav-my-notes` to `universe-private`, and add step definitions for all `Switch Universe` scenarios.
- [x] 4.3 Run the full browser **Acceptance Suite** (`DB_PORT=5434`, both default `FEATURES.categories = false` on `Switch Universe` and `VITE_FEATURE_CATEGORIES=true` on `-p web`) and verify all scenarios pass.
- [x] 4.4 Visually verify both Public (dark violet) and Private (deep emerald/teal) headers, the `Public | Private` switch, and Private sidebar `Tags`/`Notes` tabs in Playwright (desktop and mobile, light and dark modes).
- [x] 4.5 Run `openspec validate public-private-universes --type change` and confirm `git status` is clean of stray files.

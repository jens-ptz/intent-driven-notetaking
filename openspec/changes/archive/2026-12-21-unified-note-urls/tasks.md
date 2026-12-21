## 1. Acceptance Tests First (Red Phase)

- [x] 1.1 Update `acceptance-tests/support/pages/index.js` and `acceptance-tests/step-definitions/web-client.steps.js` with step definitions for unified URL assertions (`path "/public/notes"` / `"/notes"`, `?tags=...`, slugged note paths, legacy `/tags/:name?with=...` redirects, bare numeric note URLs, universe-switch tag preservation, and universe-aware Markdown tag links) and verify the new scenarios fail for the right reason before implementation.

## 2. Unified URL Helpers & Routing

- [x] 2.1 Add shared URL helpers in `apps/web/src/lib/note-url.ts` and update `apps/web/src/lib/tag-selection.ts` for `slugifyTitle`, `formatNoteSlug`, `parseNoteIdParam`, `parseTagsParam`, `notesListPath`, `noteDetailPath`, and `noteEditPath`.
- [x] 2.2 Update `apps/web/src/App.tsx` to serve `PublicFeedPage` at both `/` and `/public/notes`, route `/public/notes/:idSlug`, `/notes/:idSlug`, and `/notes/:idSlug/edit`, and redirect legacy `/tags/:name` (including `?with=...`) to `/public/notes?tags=...`.

## 3. Public/Private Pages, Sidebar, Header Switch & Markdown Links

- [x] 3.1 Update `apps/web/src/pages/PublicFeedPage.tsx` (and `PublicNoteList.tsx`, `TagList.tsx`, `TagsPage.tsx`) so `/public/notes` handles `?tags=...` + `?noteType=...` with active tag chips, empty-state messaging, and slugged + tag-preserving card links.
- [x] 3.2 Update `apps/web/src/pages/PublicNotePage.tsx`, `apps/web/src/pages/NoteListPage.tsx`, `apps/web/src/pages/NoteDetailPage.tsx`, and `apps/web/src/pages/NoteEditorPage.tsx` to resolve `:idSlug` via `parseNoteIdParam` and preserve `?tags=...` across card, edit, duplicate, and back navigation.
- [x] 3.3 Simplify `apps/web/src/components/Sidebar.tsx`, `apps/web/src/components/SidebarNotesPanel.tsx`, `apps/web/src/components/SidebarTagPanel.tsx`, and `apps/web/src/components/Layout.tsx` so `?tags=...` in the URL is the single source of truth (removing `sessionStorage` tag mirroring), sidebar note links use `<id>-<slug>?tags=...`, clearing all tags on `/public/notes?tags=...` widens to `/public/notes`, and the Public/Private header switch preserves `?tags=...`.
- [x] 3.4 Update `apps/web/src/components/Markdown.tsx` so internal links render via React Router `<Link>` and `/tags/:name` links resolve within the active universe (`/notes?tags=:name` in Private, `/public/notes?tags=:name` in Public) while external links continue opening in `target="_new"`.

## 4. Verification

- [x] 4.1 Run `tsc --noEmit && vite build` in `apps/web`, run the web acceptance suite (`DB_PORT=5434` with default flags and `VITE_FEATURE_CATEGORIES=true`) until 100% green, and verify visually in Playwright.
- [x] 4.2 Run `openspec validate unified-note-urls --type change` and `extract-gherkin` + `gherkin-lint` before archive.

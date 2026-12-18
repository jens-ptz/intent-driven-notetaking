## 1. Web client helpers and API filter

- [ ] 1.1 Extend `api.myNotes` in `apps/web/src/api/client.ts` to accept an optional `filter?: { noteType?: string }` argument and append `?noteType=<slug>` when set.
- [ ] 1.2 Add `apps/web/src/lib/note-actions.ts` exporting `TITLE_MAX_LENGTH = 200`, `formatDuplicateTitle(title: string, maxLength?: number): string`, and `shouldNavigateOnCardClick(event: React.MouseEvent<HTMLElement>): boolean` (ignoring non-primary buttons, modifier keys, `defaultPrevented`, active text selection, and interactive descendants `a, button, input, select, textarea, label, [role="menu"], [role="menuitem"], [data-card-no-nav]`).

## 2. Shared card list and action menu components

- [ ] 2.1 Create `apps/web/src/components/NoteActionsMenu.tsx` — a dependency-free, accessible three-dot (`⋮`) popover menu (`aria-haspopup="menu"`, `aria-expanded`, `role="menu"`, `role="menuitem"`, outside-click and `Escape` dismissal, `stopPropagation` on clicks) supporting `Edit`, optional `Duplicate`, conditional `Request publication` (`PRIVATE`) / `Withdraw` (`PUBLISHED`), and destructive `Delete`, with a `busy` prop to disable items during pending mutations.
- [ ] 2.2 Extract `apps/web/src/components/NoteCardList.tsx` with the persisted **List** / **Cards** switcher (`localStorage` key `'public-notes-view'`, default `'list'`), responsive `1/2/3`-column card grid, clickable card navigation via `shouldNavigateOnCardClick`, sanitized abstract or ≤ 140-char snippet, optional header badge / metadata slot, and a bottom-aligned footer holding linked **Tags** on the left and an optional `renderActions` slot anchored to the bottom right.
- [ ] 2.3 Refactor `apps/web/src/components/PublicNoteList.tsx` into a thin wrapper around `NoteCardList`, preserving all existing `feed-item*`, `public-notes-list`, `public-notes-view-switcher`, `view-mode-list`, and `view-mode-cards` `data-testid` attributes and enabling full-card click navigation to `/public/notes/:id`.

## 3. My notes page and Owner Note Detail view

- [ ] 3.1 Update `apps/web/src/pages/NoteListPage.tsx` to replace the table with `NoteCardList`, add the **Note Type** filter dropdown (`data-testid="my-notes-type-filter"`, synced with `?noteType=<slug>`) beside **New note**, show an empty state (`data-testid="note-list-empty"`), link titles and cards to `/notes/:id` (view mode), display `PublicationBadge` (`data-testid="note-row-state"`), and wire the bottom-right `NoteActionsMenu` (`Edit`, `Request publication`, `Withdraw`, `Delete`) with cache invalidation and inline error display.
- [ ] 3.2 Create `apps/web/src/pages/NoteDetailPage.tsx` rendering the **Owner**'s **Note** inside `<article data-testid="owner-note"><Card>` matching `PublicNotePage` (title, `PublicationBadge`, **Note Type** badge, updated date, `rejectionReason` alert when present, sanitized abstract lead, sanitized markdown body, **Categories** gated by `FEATURES.categories`, and linked **Tags**), with a bottom-right `NoteActionsMenu` offering `Edit`, `Duplicate` (`formatDuplicateTitle` → `api.createNote` preserving `abstract`, `text`, `noteTypeId`, `tags`, `categoryIds` → navigate to `/notes/:newId/edit`), `Request publication`, `Withdraw`, and `Delete` (navigate to `/notes`).
- [ ] 3.3 Register `<Route path="/notes/:id" element={<RequireSession><NoteDetailPage /></RequireSession>} />` in `apps/web/src/App.tsx`.

## 4. Build, Acceptance Suite, and validation

- [ ] 4.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [ ] 4.2 Update `acceptance-tests/support/pages/index.js` (`NoteListPage.openEditor` via `⋮` → `Edit`, `NoteListPage.delete` via `⋮` → `Delete`, add `openCard`, `selectNoteType`, `switchViewMode`, `chooseAction`, and add `NoteDetailPage` page object) and add step definitions in `acceptance-tests/steps/web-client.steps.js` for all new scenarios in `specs/web-client/spec.md`.
- [ ] 4.3 Run the unified **Acceptance Suite** against the live dev servers / test DB (`DB_PORT=5434`) and verify all scenarios pass, including the updated `Read Public Feed`, `Manage Notes`, and `View Owned Note` scenarios.
- [ ] 4.4 Run a quick visual/interactive check in Playwright against `http://localhost:5273` to confirm card clicks, inner link preservation, `⋮` popover placement (no clipping in list or card mode, light and dark themes), and `/notes/:id` detail + duplicate flow.
- [ ] 4.5 Run `openspec validate my-notes-card-view-and-actions --type change` and confirm the working tree is clean of stray files before committing.

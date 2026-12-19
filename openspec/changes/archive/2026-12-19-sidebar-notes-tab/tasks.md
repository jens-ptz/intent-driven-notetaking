## 1. Sidebar tag-selection persistence and Notes panel

- [x] 1.1 Create `apps/web/src/components/SidebarNotesPanel.tsx` rendering published **Notes** matching `selectedTags` (querying `['public-feed', 'tags', selectionKey]` when non-empty or `['public-feed', '']` when empty), sorted by `updatedAt ?? publishedAt` descending, with compact selected-tag chips + **Clear all** (`sidebar-notes-selected`, `sidebar-notes-tag-chip`, `sidebar-notes-clear`), live title filter (`sidebar-note-filter`, `Enter` opens first match), 20-item **Show more** paging (`sidebar-note-more`), active-note highlight (`aria-current="page"`), and empty/no-match states (`sidebar-note-empty`, `sidebar-note-no-match`).
- [x] 1.2 Update `apps/web/src/components/SidebarTagPanel.tsx` to accept the shared `selectedTags`, `onRemoveTag`, and `onClearTags` props from `Sidebar` so removing chips or clearing tags stays synchronized across **Tags** and **Notes** tabs on both `/tags/:name` and `/public/notes/:id`.
- [x] 1.3 Update `apps/web/src/components/Sidebar.tsx` to:
  - Add `'notes'` to `SidebarTab` and always render the accessible `role="tablist"` (`Tags` | `Notes` when `FEATURES.categories` is `false`; `Categories` | `Tags` | `Notes` when `true`) with compact tab padding and keyboard navigation (`ArrowLeft`, `ArrowRight`, `Home`, `End`).
  - Persist `sidebar-tab` (`'categories' | 'tags' | 'notes'`) in `sessionStorage` and ensure switching to the **Notes** tab while on `/tags/:name` is never overridden by the `/tags/:name` auto-activation effect.
  - Manage and persist `selectedTags` (`sessionStorage` key `'sidebar-selected-tags'`): authoritative from `/tags/:name?with=...`, preserved across `/public/notes/:id` (with in-place remove/clear updates), and cleared on routes outside `/tags/:name` and `/public/notes/:id`.
  - Render `<SidebarNotesPanel>` inside `id="sidebar-panel-notes"` (`data-testid="sidebar-panel-notes"`) and pass `currentNoteId` from `useMatch('/public/notes/:id')`.

## 2. Build, Acceptance Suite, and validation

- [x] 2.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [x] 2.2 Extend `SidebarPage` in `acceptance-tests/support/pages/index.js` (`openNotesTab`, `activeTab` handling `'notes'`, `noteTitles`, `filterNotes`, `followNote`, `showMoreNotes`, `clearNotesTags`, `currentNoteTitle`) and add step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for all `Browse Sidebar Notes` scenarios.
- [x] 2.3 Run the browser **Acceptance Suite** (`DB_PORT=5434`, testing both default `FEATURES.categories = false` for `Browse Sidebar Notes` and `VITE_FEATURE_CATEGORIES=true` for full sidebar regression) and verify all scenarios pass.
- [x] 2.4 Visually check both 2-tab (`Tags` | `Notes`) and 3-tab (`Categories` | `Tags` | `Notes`) layouts in Playwright (desktop and mobile, light and dark themes) to confirm tab alignment, active-note highlight, and zero overflow.
- [x] 2.5 Run `openspec validate sidebar-notes-tab --type change` and confirm `git status` is clean of stray files.

## 1. Acceptance Tests First (Red Phase)

- [x] 1.1 Add page object helpers in `acceptance-tests/support/pages/index.js` and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for following the back-to-notes link on **Note** detail pages and the list link in the **Sidebar Menu** Notes header (desktop & mobile), and verify the new scenarios fail for the right reason.

## 2. Web Client Implementation (`apps/web`)

- [x] 2.1 Create `BackToNotesLink` (`apps/web/src/components/BackToNotesLink.tsx`) displaying `← Back to notes` (with inline selected **Tags** summary when present) linked via `notesListPath(universe, selectedTags, noteType)` and integrate it above the **Note** card on `apps/web/src/pages/PublicNotePage.tsx` and `apps/web/src/pages/NoteDetailPage.tsx`.
- [x] 2.2 Add the compact `List` link (`data-testid="sidebar-notes-list-link"`) to the **Sidebar Menu** desktop `Notes` pane header in `apps/web/src/components/Sidebar.tsx` and mobile `Notes` tab in `apps/web/src/components/SidebarNotesPanel.tsx` whenever a **Note** route is active, preserving selected **Tags** and closing the mobile drawer on click.

## 3. Verification

- [x] 3.1 Build `apps/web` (`tsc --noEmit` and `vite build`) cleanly and run the full **Acceptance Suite** (`-p web` with `VITE_FEATURE_CATEGORIES=true`) until 100% green.
- [x] 3.2 Run `openspec validate return-to-filtered-note-list --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.

## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

Start Note:

- [x] 2.1 web-client: add helpers to `SidebarPage` in `acceptance-tests/support/pages/index.js` — locate `sidebar-add-note`, report its box relative to the notes list's visible area (desktop pane or mobile drawer) and whether it is round (equal width and height, fully rounded), scroll the notes list to its end, and report whether the last `sidebar-note-item` is clear of the button
- [x] 2.2 web-client: `Then the sidebar notes list offers a round add note button at its lower right` — red → green → commit
- [x] 2.3 web-client: `When {word} clicks the add note button in the sidebar` — red → green → commit
- [x] 2.4 web-client: `Then the new note editor is shown` (editor visible at `/notes/new`) — red → green → commit
- [x] 2.5 web-client: `Given {word} owns {int} private notes` (created through the API, as `{int} published notes exist` does) — red → green → commit
- [x] 2.6 web-client: `When {word} scrolls the sidebar notes list to its end` (loading further pages with "Show more" until none remains) — red → green → commit
- [x] 2.7 web-client: `Then the add note button does not cover the last sidebar note` — red → green → commit
- [x] 2.8 web-client: `When {word} opens the sidebar notes tab` (opens the drawer if closed, selects the Notes tab when the sidebar is tabbed) — red → green → commit
- [x] 2.9 web-client: `Then the sidebar notes list offers no add note button` — red → green → commit

Leave Editor:

- [x] 2.10 web-client: add helpers to `NoteEditorPage` in the page objects — click `editor-back`, the discard dialog and its two buttons, and the current editor text
- [x] 2.11 web-client: `When {word} goes back from the editor` — red → green → commit
- [x] 2.12 web-client: `Then she is asked whether to discard her unsaved changes` — red → green → commit
- [x] 2.13 web-client: `When {word} chooses to keep editing` and `Then the editor still holds the text {string}` — red → green → commit
- [x] 2.14 web-client: `When {word} chooses to discard her changes` and `Then the owner note does not show the text {string}` — red → green → commit

Implementation that turns the steps green (code zone, `apps/web`):

- [x] 2.15 Add `SidebarAddNoteButton` and render it from `apps/web/src/components/Sidebar.tsx` in the desktop notes pane and after the mobile Notes tab panel, only when `universe === 'private'`, positioned as in design decision 1 and wired to `handleNavigate`
- [x] 2.16 Give `apps/web/src/components/SidebarNotesPanel.tsx` bottom padding in the Private universe so the last entry and "Show more" clear the button
- [x] 2.17 Add the back control to `apps/web/src/pages/NoteEditorPage.tsx` with the label and target from design decision 3
- [x] 2.18 Add the in-page discard prompt to `apps/web/src/pages/NoteEditorPage.tsx` as in design decision 4 (focus on "Keep editing", Escape and backdrop keep editing)

Added during apply — guard on every exit, and the hover turn:

- [x] 2.19 web-client: `When {word} presses the browser back button` — red → green → commit
- [x] 2.20 web-client: `Given the browser prefers reduced motion`, `When {word} hovers over the add note button in the sidebar`, `Then the plus sign of the add note button is turned` and `... is not turned` (read the icon's settled transform) — red → green → commit
- [x] 2.21 Create the router as a data router in `apps/web/src/main.tsx` (design decision 5), keeping `App.tsx` and its routes unchanged
- [x] 2.22 In `apps/web/src/pages/NoteEditorPage.tsx`, hold navigation with `useBlocker` while dirty and drive the discard prompt from the blocker (`proceed` / `reset`); the back control just navigates (design decisions 4 and 5)
- [x] 2.23 Let the editor's own post-save and canonical-slug redirects bypass the guard (design decision 6)
- [x] 2.24 Register the `beforeunload` confirmation while dirty (design decision 7)
- [x] 2.25 Add the quarter-turn to the add-note button's icon with the reduced-motion exception (design decision 8)

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the floating button on desktop and in the mobile drawer (short and long lists, light and dark theme), and the back control and discard prompt at 320 and 1280 pixel viewports
- [x] 3.4 Run `openspec validate sidebar-add-note-and-editor-back --type change` and `extract-gherkin` + `gherkin-lint` before archive

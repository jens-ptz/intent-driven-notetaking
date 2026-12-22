## Context

**Sidebar.** `Sidebar.tsx` renders the notes list (`SidebarNotesPanel`) in two layouts. On desktop it is the right-hand pane of a split sidebar: a `flex min-h-0 flex-col` column with a fixed heading and its own scrolling area. On mobile the whole drawer (`aside`) is one scrolling column holding a tab strip and the active tab's panel. `Sidebar` already receives `universe`; `Layout` only ever passes `private` for a signed-in user.

**Editor.** `NoteEditorPage.tsx` serves both `/notes/new` and `/notes/:idSlug/edit`. It already computes `isDirty` (shown as an "Unsaved changes" badge and used to enable Save) and knows the saved **Note** (`data`) and the active tag selection. It has no navigation out of the page and no leave guard. The display page is `NoteDetailPage` at `/notes/:idSlug`; `noteDetailPath` and `notesListPath` build both targets.

There is no dialog component in `apps/web/src/components/ui`; the existing popovers (`NoteActionsMenu`, `NavOverflowMenu`) are hand-rolled.

### Component view (lightweight C4-inspired, ASCII)

```text
Web client (React SPA, apps/web)
+--------------------------------------------------------------------------+
| Layout                                                                   |
| +--------------------------------+ +-----------------------------------+ |
| | Sidebar Menu                   | | main                              | |
| | +-----------+ +--------------+ | |  NoteEditorPage                   | |
| | | Tags pane | | Notes pane   | | |   [<- Back to note]   <-- new     | |
| | |           | | Sidebar-     | | |   title, fields, Save ...         | |
| | |           | | NotesPanel   | | |   +---------------------------+   | |
| | |           | | (scrolls)    | | |   | Discard changes?  <-- new |   | |
| | |           | |              | | |   | [Keep editing] [Discard]  |   | |
| | |           | |          (+) | | |   +---------------------------+   | |
| | +-----------+ +----------^---+ | |        |                |          | |
| +--------------------------|-----+ |        v                v          | |
|                            |       |  NoteDetailPage    NoteListPage    | |
|        new, private only --+------>|  (saved note)      (unsaved note)  | |
|        navigates to /notes/new     +-----------------------------------+ |
+--------------------------------------------------------------------------+
```

- Two independent touch points: the notes pane of `Sidebar`, and `NoteEditorPage`.
- Both only navigate between existing routes; no route, API call, or data shape is added.
- Assumption: `universe === 'private'` implies a session, as `Layout` derives it today.

## Goals / Non-Goals

**Goals:**

- One-click note creation from the sidebar notes list in the Private universe, on desktop and mobile.
- The button stays put while the list scrolls and never hides list content.
- A way back from the editor that cannot lose unsaved work by a single click.

**Non-Goals:**

- Guarding every other way of leaving the editor (sidebar links, header, browser back).
- Replacing or restyling the toolbar's "New note" button.
- A reusable dialog system.

## Decisions

### 1. `Sidebar` places the button; the panel only reserves room

- **Decision**: Add a small `SidebarAddNoteButton` (a `Link` to `/notes/new` styled as a round primary button, `aria-label="New note"`, `data-testid="sidebar-add-note"`) rendered by `Sidebar.tsx` when `universe === 'private'`:
  - Desktop: the notes pane becomes `relative`; the button is `absolute right-4 bottom-4`, outside the pane's scrolling area, so it does not move with the list.
  - Mobile: rendered after the Notes tab panel as `sticky bottom-4 mt-auto self-end mr-4` inside the drawer's scrolling flex column. `mt-auto` rests it at the bottom when the list is short; `sticky` keeps it there when the list is long.
  - `SidebarNotesPanel` gets bottom padding in the Private universe (about the button's height plus its offset) so the last entry and "Show more" clear the button at the end of the scroll.
  - Its click calls the existing `handleNavigate`, which closes the mobile drawer.
- **Rationale**: Where the button can be pinned depends on which element scrolls, and that differs between the two layouts. `Sidebar` owns that structure; the panel does not know it.
- **Alternatives considered**:
  - *Render it inside `SidebarNotesPanel` with `position: sticky`*: one place, but a sticky element only pins when its container overflows, so with a short list it would sit directly under the last note instead of at the bottom of the pane.
  - *`position: fixed`*: the drawer is transformed for its slide animation, which makes it the containing block for fixed descendants; on mobile the button would then scroll away with the list.

### 2. A link, not a button with a click handler

- **Decision**: The control is a router `Link`.
- **Rationale**: It only navigates. A link gets middle-click, "open in new tab", and correct semantics for free; the round shape is styling.
- **Alternative considered**: a `<button>` calling `navigate`, as the toolbar's "New note" does. Works, but loses link behaviour for no gain.

### 3. Back control at the top of the editor, target chosen by saved state

- **Decision**: A ghost-styled control above the page title, `data-testid="editor-back"`, labelled "Back to note" for a saved **Note** and "Back to notes" for an unsaved one. Target: `noteDetailPath('private', data, selectedTags)` or `notesListPath('private', selectedTags)`.
- **Rationale**: Top-left is where a back affordance is expected and it keeps the footer for write actions (Save, Request publication). Reusing the path helpers preserves `?tags=...` like every other note link.
- **Alternative considered**: a "Cancel" button in the footer next to Save. Rejected: "cancel" suggests undoing a saved state, and it would sit among the write actions.

### 4. In-page discard prompt, only when there are unsaved changes

- **Decision**: When `isDirty`, the back control opens a small modal prompt instead of navigating: `role="alertdialog"`, `aria-modal="true"`, labelled "Discard changes?", with "Keep editing" (focused on open, also triggered by Escape and by clicking the backdrop) and "Discard changes". Test ids: `editor-discard-dialog`, `editor-discard-cancel`, `editor-discard-confirm`. Hand-rolled in `NoteEditorPage`, following the existing popover pattern.
- **Rationale**: The page already knows `isDirty`. A native `window.confirm` would be unstyled, cannot be themed, and blocks the page in a way the browser-driven **Acceptance Suite** handles poorly. Defaulting focus and Escape to "Keep editing" makes the safe choice the easy one.
- **Alternatives considered**:
  - *`window.confirm`*: rejected for the reasons above.
  - *React Router's `useBlocker` for every navigation*: the right tool for a general leave guard, but that is a wider behaviour change (it would also intercept sidebar and header navigation) and is explicitly out of scope.

## Risks / Trade-offs

- [The floating button covers part of a sidebar entry mid-scroll] -> Inherent to a floating button; the reserved bottom padding guarantees every entry can be scrolled clear of it, which a scenario checks.
- [Two ways to start a note on the note list page (toolbar button and sidebar button)] -> Accepted by the requester; the sidebar one is also there on the display and editor pages, where the toolbar is not.
- [Unsaved changes can still be lost through other exits] -> Stated as out of scope; `useBlocker` is the natural follow-up.
- [Clicking the sidebar (+) while editing with unsaved changes navigates to a fresh editor and drops them] -> Same class as the previous risk: an exit other than the back control. Left unguarded for now.

## Migration Plan

Pure client-side change; ships with the web client build. Rollback is reverting the commit.

## Open Questions

None. No in-force ADR needs revisiting.

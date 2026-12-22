## Context

**Sidebar.** `Sidebar.tsx` renders the notes list (`SidebarNotesPanel`) in two layouts. On desktop it is the right-hand pane of a split sidebar: a `flex min-h-0 flex-col` column with a fixed heading and its own scrolling area. On mobile the whole drawer (`aside`) is one scrolling column holding a tab strip and the active tab's panel. `Sidebar` already receives `universe`; `Layout` only ever passes `private` for a signed-in user.

**Editor.** `NoteEditorPage.tsx` serves both `/notes/new` and `/notes/:idSlug/edit`. It already computes `isDirty` (shown as an "Unsaved changes" badge and used to enable Save) and knows the saved **Note** (`data`) and the active tag selection. It has no navigation out of the page and no leave guard. The display page is `NoteDetailPage` at `/notes/:idSlug`; `noteDetailPath` and `notesListPath` build both targets.

**Router.** `main.tsx` mounts the app under `<BrowserRouter>`; `App.tsx` declares every route with `<Routes>`. React Router (v7 here) can hold a navigation only through `useBlocker`, which works solely under a data router (`createBrowserRouter` + `RouterProvider`).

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
- No way out of the editor loses unsaved work by a single click.
- A small hover cue on the floating button that respects reduced motion.

**Non-Goals:**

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

### 4. One in-page discard prompt for every exit

- **Decision**: Whenever a navigation away from a dirty editor is held (decision 5), a small modal prompt is shown: `role="alertdialog"`, `aria-modal="true"`, labelled "Discard changes?", with "Keep editing" (focused on open, also triggered by Escape and by clicking the backdrop) and "Discard changes". Test ids: `editor-discard-dialog`, `editor-discard-cancel`, `editor-discard-confirm`. Hand-rolled in `NoteEditorPage`, following the existing popover pattern.
- **Rationale**: The page already knows `isDirty`. A native `window.confirm` would be unstyled, cannot be themed, and blocks the page in a way the browser-driven **Acceptance Suite** handles poorly. Defaulting focus and Escape to "Keep editing" makes the safe choice the easy one. The shared `Button` does not forward refs on React 18, so focus is managed through refs on the plain wrapper elements.
- **Alternatives considered**:
  - *`window.confirm`*: rejected for the reasons above.
  - *A separate warning-only popup for exits other than the back control*, and *a prompt that also offers "Save and leave"*: both rejected by the requester in favour of one prompt everywhere. Saving from a prompt would also re-submit a published **Note** for moderation without the user pressing Save.

### 5. Hold navigation with `useBlocker`, on a data router

- **Decision**: `main.tsx` creates the router with `createBrowserRouter([{ path: '*', element: <Root /> }])` and renders `RouterProvider`, where `Root` is today's tree (`SessionProvider` > `App`). `App.tsx` keeps its `<Routes>` untouched. `NoteEditorPage` calls `useBlocker` with a function that holds a navigation when the editor is dirty and the destination differs from the current location. A held navigation opens the prompt of decision 4: "Discard changes" calls `blocker.proceed()`, "Keep editing" calls `blocker.reset()`. The back control simply navigates and is held like any other exit.
- **Rationale**: `useBlocker` is the router's own mechanism and the only one that also catches the browser's back and forward buttons. A single catch-all route rendering the existing descendant `<Routes>` is React Router's documented incremental path to a data router: no route definition moves, and `PageTransition`, which stages on `useLocation`, sees no location change while a navigation is held.
- **Alternatives considered**:
  - *Intercept clicks on links globally*: misses programmatic `navigate` calls (the Public / Private switch, sign-out) and the browser's back button.
  - *Monkey-patch `history`*: fragile and bypasses the router's state.
  - *Rewrite all routes as data-router route objects*: unnecessary for this; can be done later if loaders are ever wanted.

### 6. The editor's own navigations bypass the guard

- **Decision**: A ref (`allowNavigationRef`) is set immediately before the editor navigates on its own behalf after a successful save (to the new **Note**'s edit URL, or to a renamed slug) and before the canonical-slug redirect on load; the blocker function returns "do not hold" while it is set, and it is cleared once the location has changed.
- **Rationale**: Right after a save resolves, the navigation is issued in the same tick as the state update that makes the editor clean, so the blocker would still see the previous render's `isDirty`. Without the bypass, saving a new **Note** would prompt to discard the changes just saved.
- **Alternative considered**: delay the redirect until a later render. Works, but makes the save flow depend on effect timing.

### 7. Native confirmation for reload and tab close

- **Decision**: While dirty, register a `beforeunload` handler that calls `preventDefault()`.
- **Rationale**: Unloading the document is outside the router; the browser only allows its own generic confirmation there.
- **Alternative considered**: nothing for reload or close. Rejected: it is the one exit that would still lose work silently.

### 8. Quarter-turn of the plus sign on hover and focus

- **Decision**: The button is a `group`; its icon gets `transition-transform duration-200 group-hover:rotate-90 group-focus-visible:rotate-90 motion-reduce:transition-none motion-reduce:group-hover:rotate-0 motion-reduce:group-focus-visible:rotate-0`.
- **Rationale**: Turning the icon rather than the button keeps the hit area and shadow still. A quarter-turn of a plus sign ends looking identical, so the cue is the motion itself and nothing is left visually "stuck". Under reduced motion there is neither a transition nor a rotation.
- **Alternative considered**: rotating the whole button, or a continuous spin. More movement than a small cue needs.

## Risks / Trade-offs

- [The floating button covers part of a sidebar entry mid-scroll] -> Inherent to a floating button; the reserved bottom padding guarantees every entry can be scrolled clear of it, which a scenario checks.
- [Two ways to start a note on the note list page (toolbar button and sidebar button)] -> Accepted by the requester; the sidebar one is also there on the display and editor pages, where the toolbar is not.
- [The router bootstrap changes for the whole app] -> Only `main.tsx` changes; every existing scenario runs through the new router and must stay green.
- [Signing out of a dirty editor: the session is ended before the navigation to the feed is issued, so the prompt may appear for a session that is already gone, and the route guard then replaces the editor] -> The unsaved text is lost in that case, as it is today. Guarding sign-out properly means asking before the logout request, which belongs in `Layout`; left as a known gap.
- [Session expiry replaces the editor with the sign-in redirect] -> The editor unmounts, so its guard does not apply; unchanged from today.
- [`useBlocker` allows one active blocker] -> Only the editor registers one.
- [The native reload/close confirmation cannot be styled or worded] -> Browser behaviour; accepted.

## Migration Plan

Pure client-side change; ships with the web client build. Rollback is reverting the commit.

## Open Questions

None. No in-force ADR needs revisiting.

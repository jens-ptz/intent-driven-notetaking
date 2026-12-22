## Why

Two small gaps in how a **Registered User** moves around their own **Notes**:

- Starting a **Note** is only possible from the toolbar of the note list page. While reading or editing a **Note**, the **Sidebar Menu** still lists the user's **Notes**, but offers no way to add one, so the user has to go back to the list first.
- The note editor is a dead end. It has no control leading back to the **Note** it edits, and nothing protects unsaved changes: leaving by any route drops them silently.

## What Changes

**A round floating add-note button over the sidebar notes list**

- In the Private universe, a round **+** button floats over the lower part of the **Sidebar Menu**'s notes list: bottom right of the notes pane on desktop, and of the Notes tab in the mobile drawer.
- It stays in place while the list scrolls, and the list keeps enough bottom room that the button never hides the last entry or the "Show more" control.
- Clicking it opens the note creation page (`/notes/new`). On mobile the drawer closes, as it does for any other sidebar link.
- It is not shown to visitors, nor to a signed-in user browsing the Public universe.
- The existing "New note" button in the note list toolbar stays as it is.

**A back button in the note editor**

- The editor gains a back control. For an existing **Note** it leads to that **Note**'s display page (`/notes/<id>-<slug>`); for a **Note** that has not been saved yet it leads to the note list. Active `?tags=...` are preserved, as on every other note link.
- With no unsaved changes it navigates at once. With unsaved changes it first asks, in the page, whether to discard them: "Discard changes" leaves, "Keep editing" stays with everything typed intact.

**Decisions taken with the requester**

- The floating button belongs to the sidebar notes list, not to the main note list, and the toolbar's "New note" button is kept.
- It appears in the Private universe only.
- The back button asks before discarding unsaved changes, rather than leaving at once or saving implicitly.

**Assumptions recorded**

- A not-yet-saved **Note** has no display page, so its back button leads to the note list.
- The discard prompt guards the back button only. Leaving the editor by other routes (sidebar links, the header, the browser's own back button) behaves as today.

**Not in this change**

- A general unsaved-changes guard for every way of leaving the editor.
- Any change to the note list toolbar, the display page, or the public pages.
- Any API, shared-package, or database change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-client`:
  - `Start Note` (added): a **Registered User** in the Private universe starts a new **Note** from a round floating button over the sidebar notes list, on desktop and mobile; it is absent for visitors and in the Public universe.
  - `Leave Editor` (added): the editor offers a way back to the **Note**'s display page (or the note list for an unsaved **Note**) and asks before discarding unsaved changes.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/Sidebar.tsx`: render the floating button in the notes pane (desktop) and Notes tab (mobile) when the universe is private.
  - `apps/web/src/components/SidebarNotesPanel.tsx`: bottom padding so the button never covers the last entry.
  - `apps/web/src/pages/NoteEditorPage.tsx`: the back control and the in-page discard prompt.
- **Acceptance Suite** (`acceptance-tests`):
  - New step definitions in `acceptance-tests/step-definitions/web-client.steps.js` and helpers on the sidebar and editor page objects in `acceptance-tests/support/pages/index.js`.
- **Existing scenarios**: unaffected by design; no existing control changes its test id, label, or position.

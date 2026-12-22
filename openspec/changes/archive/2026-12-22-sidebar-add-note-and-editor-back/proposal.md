## Why

Two small gaps in how a **Registered User** moves around their own **Notes**:

- Starting a **Note** is only possible from the toolbar of the note list page. While reading or editing a **Note**, the **Sidebar Menu** still lists the user's **Notes**, but offers no way to add one, so the user has to go back to the list first.
- The note editor is a dead end. It has no control leading back to the **Note** it edits, and nothing protects unsaved changes: leaving by any route drops them silently.

## What Changes

**A round floating add-note button over the sidebar notes list**

- In the Private universe, a round **+** button floats over the lower part of the **Sidebar Menu**'s notes list: bottom right of the notes pane on desktop, and of the Notes tab in the mobile drawer.
- It stays in place while the list scrolls, and the list keeps enough bottom room that the button never hides the last entry or the "Show more" control.
- Clicking it opens the note creation page (`/notes/new`). On mobile the drawer closes, as it does for any other sidebar link.
- Its plus sign turns a quarter on hover and keyboard focus, as a small cue that it is interactive. It stays still when the user prefers reduced motion.
- It is not shown to visitors, nor to a signed-in user browsing the Public universe.
- The existing "New note" button in the note list toolbar stays as it is.

**A back button in the note editor**

- The editor gains a back control. For an existing **Note** it leads to that **Note**'s display page (`/notes/<id>-<slug>`); for a **Note** that has not been saved yet it leads to the note list. Active `?tags=...` are preserved, as on every other note link.
- With no unsaved changes it navigates at once. With unsaved changes it first asks, in the page, whether to discard them: "Discard changes" leaves, "Keep editing" stays with everything typed intact.

**Unsaved changes are guarded on every way out of the editor**

- While the editor holds unsaved changes, any navigation away from it is held and the same prompt is shown: the back control, sidebar links, the header (brand, Public / Private switch, administration links, Sign in / out), the floating add-note button, and the browser's own back and forward buttons.
- "Discard changes" continues to wherever the user was going; "Keep editing" cancels the navigation.
- Saving clears the guard: after Save, leaving asks nothing. The editor's own redirect after saving a new **Note** is never held.
- Reloading or closing the tab cannot show an in-page prompt; there the browser's own "leave site?" confirmation is requested instead.

**Decisions taken with the requester**

- The floating button belongs to the sidebar notes list, not to the main note list, and the toolbar's "New note" button is kept.
- It appears in the Private universe only.
- The back button asks before discarding unsaved changes, rather than leaving at once or saving implicitly.
- Added during apply: every other exit from a dirty editor is guarded too, with the same prompt as the back button (rather than a separate warning, or a prompt that also offers to save).
- Added during apply: the plus sign turns on hover.

**Assumptions recorded**

- A not-yet-saved **Note** has no display page, so its back button leads to the note list.
- Reload and tab close use the browser's native confirmation, since a page cannot show its own prompt there.
- Signing out from a dirty editor ends the session before the prompt can be answered; see the design's risks.

**Not in this change**

- Any change to the note list toolbar, the display page, or the public pages.
- Any API, shared-package, or database change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-client`:
  - `Start Note` (added): a **Registered User** in the Private universe starts a new **Note** from a round floating button over the sidebar notes list, on desktop and mobile; it is absent for visitors and in the Public universe.
  - `Leave Editor` (added): the editor offers a way back to the **Note**'s display page (or the note list for an unsaved **Note**), and holds every navigation away from unsaved changes until the user chooses to discard them or keep editing.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/Sidebar.tsx`: render the floating button in the notes pane (desktop) and Notes tab (mobile) when the universe is private.
  - `apps/web/src/components/SidebarNotesPanel.tsx`: bottom padding so the button never covers the last entry.
  - `apps/web/src/pages/NoteEditorPage.tsx`: the back control, the in-page discard prompt, and the guard on every navigation away from unsaved changes.
  - `apps/web/src/main.tsx`: the router is created as a data router, which React Router requires for holding navigations. All existing routes are kept as they are.
- **Acceptance Suite** (`acceptance-tests`):
  - New step definitions in `acceptance-tests/step-definitions/web-client.steps.js` and helpers on the sidebar and editor page objects in `acceptance-tests/support/pages/index.js`.
- **Existing scenarios**: unaffected by design; no existing control changes its test id, label, or position.

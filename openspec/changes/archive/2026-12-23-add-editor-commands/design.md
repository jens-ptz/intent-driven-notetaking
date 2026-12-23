## Context

`apps/web/src/pages/NoteEditorPage.tsx` renders the editor. Its command bar is the card footer: Save, and Request publication for a private **Note**, plus a remark when there are unsaved changes. A back control sits above the title.

The editor already guards every exit. `useBlocker` holds any navigation to another path while the editor is dirty, and a dialog rendered in the page asks whether to discard; `allowNavigationRef` lets the editor's own redirects through (after the first save of a new **Note**). The editor knows the **Tags** selected in the sidebar (`selectedTags`, from its address) and already computes `backTarget`: the **Note**'s display page, or the note list for a **Note** not yet saved.

Deleting uses `DELETE /notes/:id`, which requires the `DELETE` right. The **Note** the editor loads carries the current user's rights. The standard collaborator grant includes `DELETE`; a custom grant can give `EDIT` without it.

### Component view (lightweight C4-inspired, ASCII)

```text
 NoteEditorPage
 +--------------------------------------------------------------------+
 | [back]  Title ...                                                  |
 | editor / preview                                                   |
 +--------------------------------------------------------------------+
 | [Save] [View] [Request publication]        [Cancel] [Delete]       |   command bar
 +--------------------------------------------------------------------+

 Cancel --> navigate(backTarget)
              dirty?  the existing leave guard holds it and asks "Discard changes?"
 View   --> clean: navigate(display page)
            dirty: ask "Save changes?"  --Save and view--> save, then navigate
                                        --Keep editing---> stay
 Delete --> ask "Delete <title>?" (+ "unsaved changes will be lost" when dirty)
              --Delete--> DELETE /notes/:id, let the navigation through,
                          navigate(note list for the selected Tags)
              --Keep----> stay
```

- **Boundary**: one page of the web client; the API is used as it is.
- **Assumption**: every exit keeps going through the router, so the existing guard keeps catching Cancel.
- **Open questions**: none.

## Goals / Non-Goals

**Goals**

- Cancel, Delete and View are one click away while editing, and none of them loses text without a question.
- The questions look and behave like the existing discard question.

**Non-Goals**

- Changing Save, Request publication, the back control, or the leave guard itself.

## Decisions

### 1. Cancel is a navigation, so the existing guard does the asking

Cancel calls `navigate(backTarget)`, exactly like the back control. A dirty editor is held by `useBlocker` and shows the existing discard dialog; a clean one leaves at once. No second "discard" code path exists that could drift from the first.

### 2. View asks only when there is something to save, and saves through the existing mutation

A clean editor navigates to the display page. A dirty one opens a "Save changes?" dialog with "Save and view" and "Keep editing". "Save and view" runs the same save as the Save button; on success the editor is clean, so the navigation that follows passes the guard, and for a **Note** created by this save the target is the new **Note**'s display page instead of its editor. On failure the dialog closes and the editor shows the error where Save shows it.

View is disabled whenever Save would be refused locally (no title), which also covers an untouched new **Note**.

Alternative considered: three answers including "Discard and view". Rejected as a duplicate of Cancel that makes the question harder to read.

### 3. Delete always asks, in its own dialog, and bypasses the guard once confirmed

The dialog names the **Note** and, when the editor is dirty, adds that unsaved changes will be lost; it does not chain into the discard dialog, so the user answers one question, not two. On confirmation the editor calls the delete endpoint, sets `allowNavigationRef`, drops the cached lists, and navigates to `notesListPath('private', selectedTags)`. A refused deletion keeps the editor and shows the reason.

Delete is rendered only when the **Note** exists and the loaded **Note**'s rights for the current user include `DELETE`.

### 4. One dialog component for the three questions

The existing discard dialog markup becomes a small local `ConfirmDialog` used three times (discard, save-and-view, delete), so focus handling, the backdrop, Escape and the two-button layout are the same. Test identifiers of the discard dialog stay as they are; the two new dialogs get their own.

### 5. Order and weight of the buttons

Save stays first and primary. View follows it as the other way to keep one's work. Request publication keeps its place. Cancel and Delete sit at the far end, Delete in the destructive style, so the two that lose something are apart from the two that keep it. The remark about unsaved changes moves above the bar on narrow screens, where the bar wraps.

## Risks / Trade-offs

- **A slip onto Delete** → always a question first, and the button is apart from Save.
- **"Save and view" on a new Note** has two navigations in play (the existing redirect to the new **Note**'s editor, and the wanted one to its display page) → the save used by View skips the redirect and navigates once; covered by a scenario.
- **Five buttons on a phone** → the bar wraps; checked at 320 pixels.

## Migration Plan

Deploy the web client. Rollback removes the buttons.

## Open Questions

- None.

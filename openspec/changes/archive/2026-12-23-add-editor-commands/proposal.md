## Why

The note editor's command bar offers two things: Save, and Request publication. Everything else an **Owner** wants to do with the **Note** they are editing means leaving first: to see the result they go back and lose their place if they forgot to save; to throw their changes away they have to navigate somewhere and answer the leave question; to delete the **Note** they return to its page or the list and open a menu there.

## What Changes

Three buttons join Save and Request publication in the editor's command bar.

**Cancel**

- Abandons the changes and shows the **Note**'s display page.
- With unsaved changes the editor first asks, with the question it already asks whenever an editor with unsaved changes is left: discard, or keep editing. Without unsaved changes it goes straight to the display page.
- For a **Note** that has not been saved yet there is no display page; Cancel leads to the note list.

**Delete**

- Deletes the **Note** and shows the note list, filtered by the **Tags** that were selected when the editor was opened.
- The editor always asks first. When there are unsaved changes the question says that they will be lost too. Declining leaves the editor as it was, with everything typed.
- The button is offered only for a **Note** that exists and that the user may delete: not for a **Note** not yet saved, and not for someone the **Owner** has allowed to edit but not to delete.

**View**

- Shows the **Note**'s display page with what is in the editor.
- With unsaved changes the editor first asks whether to save: saving stores the **Note** and then shows it; keeping on editing stays. Without unsaved changes it goes straight to the display page.
- If saving is refused, the editor stays and shows the reason, as it does for Save.
- For a **Note** not yet saved, View saves it first in the same way and then shows it. While the **Note** cannot be saved, for example without a title, View is not available.

**Assumptions recorded**

- "Warnings" are questions asked inside the page, in the style of the existing discard question, never browser pop-ups.
- "Nav to current tags" is the note list with the **Tags** currently selected in the sidebar, which the editor already carries in its address.
- The question before View offers two answers, save and view, or keep editing. Throwing changes away is what Cancel is for.
- The back control at the top of the editor stays; it does what Cancel does.
- Deleting from the editor is the same deletion as from the note page or the list: the **Note** can no longer be read by anyone.
- The buttons wrap onto a second line on a narrow screen; nothing scrolls sideways.

**Not in this change**

- Undoing a deletion.
- Keyboard shortcuts for the commands.
- Changing Save or Request publication.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Use Editor Commands` (added): the editor's command bar offers Cancel, Delete and View with the questions described above, and leads to the **Note**'s display page or to the note list filtered by the selected **Tags**.

## Impact

- **Web client** (`apps/web`): `NoteEditorPage` gains three buttons and two questions (before deleting, before viewing with unsaved changes); the existing discard question and leave guard are reused for Cancel. No API change: deleting and saving use the existing endpoints.
- **Acceptance Suite** (`acceptance-tests`): new browser scenarios for the three commands, for a **Note** not yet saved, and for a user who may edit but not delete.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.

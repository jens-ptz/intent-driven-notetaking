## Why

To change a **Note** they are reading, a user opens the `⋮` menu and chooses Edit. Reading and correcting go together, and double-clicking the thing one wants to change is the gesture people already know for "edit this".

## What Changes

- On the page that displays a **Note** in the Private universe, double-clicking the **Note** opens it in the editor, with the selected **Tags** carried along as for the menu's Edit.
- This happens only for a user who has the right to edit the **Note**: its **Owner**, or someone the **Owner** allowed to edit. For anyone else a double-click does what it always did.
- A double-click on something that has its own function is left to that thing: links, buttons, the `⋮` menu, and audio, video and YouTube players.

**Assumptions recorded**

- "A note" is the **Note**'s display page. Note cards in a list are not included: a single click on a card already opens the **Note**, so a double-click there cannot be told from two clicks.
- The public pages are not included; they have no editing.
- Double-clicking a word no longer just selects it for a user who may edit; the editor opens instead. Selecting by dragging is unchanged.
- "Tries to" needs nothing more than the right to edit: the editor itself still loads the **Note** and reports if it cannot.

**Not in this change**

- A setting to turn the gesture off.
- Double-click on cards, in lists, or on public pages.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Edit By Double Click` (added): on a **Note**'s display page a double-click opens the editor for a user with the right to edit, except on links, controls and players.

## Impact

- **Web client** (`apps/web`): one handler on `NoteDetailPage`. No API change; the **Note** already carries the user's rights.
- **Acceptance Suite** (`acceptance-tests`): three new browser scenarios.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.

## Why

The `⋮` actions button of a **Note** sits at the bottom: in the footer of the page that displays a **Note**, and in the bottom-right corner of each note card in the note list. On a long **Note** the reader has to scroll to the end to edit, publish or delete it, and on a card the button shares a row with the **Tags**, where it moves up or down depending on how many there are. The header, which already shows the **Publication State** and the **Note Type**, is always in view and always in the same place.

## What Changes

- On the page that displays one of the **Owner**'s **Notes**, the `⋮` actions button moves from the footer into the header, to the right of the **Publication State** and **Note Type** badges.
- On each note card in the **Owner**'s note list, in both the list and the cards view, the `⋮` actions button moves from the bottom-right corner into the card header, to the right of the same badges.
- The menu itself, its entries and what they do are unchanged.
- A footer that held nothing but the button disappears: the note page and a card show a footer only when there are **Tags** (or **Categories**) to show.
- On a narrow screen the title wraps first; the badges and the button stay together on the right, or move together below the title, and nothing scrolls sideways.

**Decision taken with the requester**

- Both places change, the note page and the cards, so the button is in the same spot everywhere.

**Assumptions recorded**

- "The indicators" are the **Publication State** and **Note Type** badges in the header.
- The button is the last element in the header's row of badges, so it is the right-most one, and it keeps its current size and look.
- Clicking the button on a card still opens the menu without opening the **Note**.
- Public pages are unaffected: the **Public Feed**, the public note page and other owners' cards have no actions button.

**Not in this change**

- Any change to the menu's entries, to keyboard handling inside the menu, or to the editor's own buttons.
- Actions for anyone but the **Owner**.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Manage Notes` (changed): the `⋮` actions button of a note card is in the card header, right of the state and type badges, instead of bottom-right.
  - `View Owned Note` (changed): the `⋮` actions button of a note page is in the header, right of the state and type badges; the page shows a footer only when there is something in it.

## Impact

- **Web client** (`apps/web`): `NoteDetailPage` and `NoteCardList` move where they render the actions menu; no new component, no API change.
- **Acceptance Suite** (`acceptance-tests`): three new browser scenarios on the position of the button; existing scenarios that use the menu keep working because the button keeps its identifiers.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.

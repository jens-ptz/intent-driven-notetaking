## Context

`apps/web/src/components/NoteCardList.tsx` renders every list of note cards. The user's own list (`NoteListPage`) passes a **Publication State** badge (`renderHeaderBadges`), the **Owner** line (`renderMetaPrefix`) and the `⋮` menu (`renderActions`); the public lists (`PublicNoteList`) pass the **Owner** line only. A card today is a header (title, then badges and menu on the same row, then **Owner** and date), a body (abstract or snippet) and, when there are **Tags**, a footer. The whole card is clickable and opens the **Note**; clicks on links and controls inside it are left alone. The List and the Cards view differ only in the grid.

The acceptance suite's page objects read a card's state, **Note Type**, date and **Tags** and open its menu by locating those elements inside the card.

The sidebar's notes list already reveals a note's metadata on hover; cards will behave in the same spirit.

### Component view (lightweight C4-inspired, ASCII)

```text
 NoteCardList -> one <li> per Note -> Card (position: relative, data-details="hidden|shown")
 +--------------------------------------------------+
 | face (always there; defines the card's size)     |
 |   Title ............................. full width |
 |   text (abstract or snippet)                     |
 |   [space reserved for the bottom band]           |
 +--------------------------------------------------+
     overlaid, absolutely positioned, shown only in the details state:
 +--------------------------------------------------+
 | top band     [state][type]                   [⋮] |  data-card-region="header"
 |              by owner · updated date             |
 |                                                  |
 | bottom band  #tag #tag                           |  data-card-region="footer"
 +--------------------------------------------------+

 details shown when:   :hover (pointer that can hover)
                       :focus-within
                       the card is the long-pressed one (state in NoteCardList)
                       the card's menu is open (:has([role=menu]))
```

- **Boundary**: one component of the web client and its stylesheet.
- **Responsibility**: `NoteCardList` owns both states; its callers keep passing the same three render functions.
- **Assumption**: the bands may cover the title and the last line of the text; the face reserves room at the bottom so the **Tags** do not cover text when there is space.
- **Open questions**: none blocking.

## Goals / Non-Goals

**Goals**

- A card at rest is title and text.
- Details appear on hover, focus and long press, in two bands, without the card or its neighbours moving.
- Nothing that works on a card today stops working: opening the **Note**, the menu, the **Tag** links, the keyboard.

**Non-Goals**

- Changing the text of a card, the grid, or the callers.

## Decisions

### 1. The face defines the size; the bands are overlays

The face (title and text) is the only content in normal flow, so it alone fixes the card's height. The two bands are absolutely positioned inside the card, top and bottom, with the card's own background and a soft edge, so they sit over the face. Because they are out of flow, showing them cannot change the card's size or move a neighbour.

Alternative considered: expanding the card on hover. Cards in a grid would push each other around under the pointer.

### 2. Hidden means not visible and not reachable, yet present

In the normal state the bands have `visibility: hidden` and no opacity; in the details state they are visible and fade or slide in over about 150 ms (not at all with "reduce motion"). `visibility: hidden` keeps hidden controls out of the tab order and away from the pointer, and lets the suite ask plainly whether something is shown. The elements stay in the document, so their text remains available to a script and nothing is mounted or unmounted while the pointer moves.

For assistive technology the details are also given once, always, in a visually hidden description of the card that the title link refers to, so a screen-reader user hears state, type, owner, date and tags without needing the visual state.

### 3. Four ways into the details state, expressed in CSS where possible

A custom Tailwind utility (in `styles.css`, next to `note-card-grid`) shows the bands when any of these holds:

- the card is hovered, inside `@media (hover: hover)` so that a touch screen's sticky hover does not count;
- focus is inside the card (`:focus-within`): the title link is the first stop, and from there Tab reaches the now visible menu and **Tag** links;
- the card contains an open menu (`:has([role="menu"])`), so the details do not vanish under an open menu when the pointer strays;
- the card carries `data-details="shown"`, set for the one card that was long-pressed.

### 4. Long press is handled once, in the list

`NoteCardList` keeps the id of the long-pressed card. A touch `pointerdown` on a card starts a 500 ms timer; `pointerup`, `pointercancel`, or a move of more than a few pixels (a scroll) cancels it. When it fires, the card becomes the revealed one, the click that follows the release is swallowed so the **Note** does not open, and the browser's context menu is prevented on cards. A touch anywhere outside the revealed card, or a scroll, clears it. A tap, which ends before the timer, opens the **Note** as today.

Only touch pointers start the timer; a mouse user gets the details from hover.

### 5. The regions keep their names

The top band is `data-card-region="header"` and the bottom band `data-card-region="footer"`; the menu stays the last element after the badges in the top band. The existing requirement that the menu sits in the card header to the right of the badges therefore keeps holding, in the details state.

### 6. The suite reveals before it reads

Page-object methods that read a card's state, **Note Type**, date or **Tags**, or that open its menu, first move the pointer onto the card. Playwright's click already does that for the menu; the readers gain an explicit hover. Scenario wording does not change. New steps cover what is hidden at rest, the bands, the unchanged size, keyboard focus and long press (in a browser context with touch enabled).

## Risks / Trade-offs

- **Details are one gesture away** → intended; keyboard, pointer and touch each have a way in, and the **Note** itself shows everything.
- **Hover does not exist on touch screens, and long press is not discoverable** → the gesture is the one phones use for "more about this"; a tap still opens the **Note**, where all details are.
- **The top band covers the title** → the reader has just pointed at that card; the text stays visible. Stated in the proposal.
- **`:has()` support** → available in current Chromium, Firefox and Safari; without it the only loss is that the details hide when the pointer leaves an open menu.
- **Existing scenarios read hidden elements** → handled in the page objects (decision 6); a full suite run is the check.
- **Long press versus scrolling** → movement cancels the timer.

## Migration Plan

Deploy the web client. Rollback restores the previous card.

## Open Questions

- Should a first-time hint explain the long press on touch screens? Left out.

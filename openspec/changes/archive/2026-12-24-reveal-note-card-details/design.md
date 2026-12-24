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
- **Assumption**: the bottom band may cover the last lines of the text while the details show; the top band covers nothing.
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

The face (title, picture, text) is the only content in normal flow, so it alone fixes the card's height, which is held between 200 and 300 pixels; the text area takes what is left and cuts off what does not fit. The two bands are absolutely positioned inside the card, top and bottom. Because they are out of flow, showing them cannot change the card's size or move a neighbour.

The top band draws nothing of its own: the badges hang from the card's top edge at the right with their upper corners squared off, and the menu button sits level with the title's first line. The title therefore stays readable. The bottom band has a light grey, semi-transparent background and holds the **Owner** and date and, under them, the **Tags**; it lies over the last lines of the text.

Alternative considered: expanding the card on hover. Cards in a grid would push each other around under the pointer.

### 2. Hidden means not visible and not reachable, yet present

In the normal state the bands have `visibility: hidden` and no opacity. `visibility: hidden` keeps hidden controls out of the tab order and lets the suite ask plainly whether something is shown. The elements stay in the document, so nothing is mounted or unmounted while the pointer moves.

The bands do not take the pointer themselves, only their links and buttons do. A click or a right-click on the part of a band that covers the title or the text reaches what lies beneath, so the title link keeps working as a link, including "open in new tab".

For assistive technology the details are also given once, always, in a visually hidden description of the card that the title link refers to.

### 3. Four ways into the details state, expressed in CSS

Plain rules in `styles.css` show the bands when any of these holds:

- the card is hovered, inside `@media (hover: hover)` so that a touch screen's sticky hover does not count; here the bands wait 500 ms and then blend in over 250 ms, so that crossing a list with the pointer does not make every card flicker;
- focus is inside the card (`:focus-within`), at once;
- the card contains an open menu (`:has([role="menu"])`), at once, so the details do not vanish under an open menu when the pointer strays;
- the card carries `data-details="shown"`, set for the one card that was long-pressed, at once.

Leaving hides them quickly. With "reduce motion" the hover delay stays and the blending goes. The top band is stacked above the bottom one, so an open menu lies over the bottom band.

### 4. Long press is handled once, in the list

`NoteCardList` keeps the id of the long-pressed card. A touch `pointerdown` on a card starts a 500 ms timer; `pointerup`, `pointercancel`, or a move of more than a few pixels (a scroll) cancels it. When it fires, the card becomes the revealed one, the click that follows the release is swallowed so the **Note** does not open, and the browser's context menu is prevented on that card. A touch anywhere outside the revealed card, or a scroll, clears it. A tap, which ends before the timer, opens the **Note** as today.

Only touch pointers start the timer; a mouse user gets the details from hover.

### 5. The regions keep their names

The top band is `data-card-region="header"` and the bottom band `data-card-region="footer"`; the menu stays the last element after the badges in the top band. The existing requirement that the menu sits in the card header to the right of the badges therefore keeps holding, in the details state.

### 6. The suite reveals before it reads

Page-object methods that read a card's state, **Note Type** or date, follow its owner link, or open its menu, first move the pointer onto the card. Scenario wording does not change. New steps cover what is hidden at rest, the bands, the unchanged size, keyboard focus and long press (in a browser context with touch enabled).

### 7. Titles: two lines on a card, 100 characters everywhere

The card's title element is limited to two lines by CSS and carries the whole title as its tooltip. The sidebar's notes list was meant to have the same limit; a `block` class on the same element switched it off, and removing that class restores it.

`TITLE_MAX_LENGTH` becomes 100 in the shared package, which the API's validation uses, and in the web client's own copy, which also limits the title of a duplicate. The editor's title field gets `maxLength`, so the limit is felt while typing and not only on save. Existing longer titles are left as they are; no migration shortens them.

### 8. A card's picture comes from what the Note embeds

`cardVisualCandidates` lists, in order, what the **Note**'s abstract and text embed with the image form and that could be shown small: pictures, **Assets**, YouTube videos. `CardVisual` tries them one after another and shows the first that works: a picture; an **Asset** once the library says it is a picture or a video this reader may see (a video as a muted, control-less element showing its first frame); a YouTube video as the platform's stored thumbnail. A candidate with nothing to show (audio, an unreadable **Asset**, a picture that fails to load, a video without a stored thumbnail) gives way to the next. Advancing is tied to the candidate that asked for it, so being asked twice still advances once.

Audio and video files on other sites are not candidates: showing a frame would contact that site to draw a list, which the media rules for **Notes** avoid.

In the Cards view the result sits under the title, at most 100 pixels tall. In the List view, where a card spans the page, the title keeps the full width and the area under it is split: a square of at most 120 pixels at the left holding the medium, and the text to its right. There a medium without a picture still gets the square, with a symbol for audio or video, so that the wide layout does not depend on the kind of media.

Graphs and diagrams have no rendering on the platform and are not covered.

## Risks / Trade-offs

- **Details are one gesture away** → intended; keyboard, pointer and touch each have a way in, and the **Note** itself shows everything.
- **Hover does not exist on touch screens, and long press is not discoverable** → the gesture is the one phones use for "more about this"; a tap still opens the **Note**, where all details are.
- **The bottom band covers the last lines of the text** → only while the details show; the band is semi-transparent.
- **The menu is not there until the pointer has rested half a second** → the price of cards that do not flicker; keyboard and touch are not delayed.
- **Pictures from other sites load when a list is shown** → as they already do on the **Note**'s own page; videos on other sites are never contacted for a still.
- **An existing title longer than 100 characters blocks the next save of its Note** → the editor shows the refusal; the author shortens the title once.
- **On a narrow screen the square leaves a narrow column for the text** → accepted for now; falling back to the small picture below a width is a possible refinement.
- **`:has()` support** → available in current Chromium, Firefox and Safari; without it the only loss is that the details hide when the pointer leaves an open menu.
- **Existing scenarios read hidden elements** → handled in the page objects (decision 6); a full suite run is the check.
- **Long press versus scrolling** → movement cancels the timer.

## Migration Plan

Deploy the web client. Rollback restores the previous card.

## Open Questions

- Should a first-time hint explain the long press on touch screens? Left out.

## Why

A note card shows everything at once: the title shares its line with the **Publication State**, the **Note Type** and the `⋮` menu, the **Owner** and the date sit beneath, and the **Tags** take a row at the bottom. In a list of cards most of that is the same from card to card, and it crowds what tells the cards apart: the title and the text. A long title wraps early because a third of its line is taken, and the eye has to skip badges to read.

## What Changes

Every note card gets two states.

**Normal**

- The title, across the full width of the card, and under it the text: the abstract, or the beginning of the **Note**.
- Nothing else: no **Publication State**, no **Note Type**, no menu, no **Owner**, no date, no **Tags**.

**Details** (pointer resting on the card, or keyboard focus inside it, or a long press on a touch screen)

- At the top right, hanging from the card's top edge, the **Publication State** and the **Note Type**; level with the title, the `⋮` menu. Nothing is drawn behind them, so the title stays readable.
- A band at the bottom of the card, light grey and semi-transparent, with the **Owner** and the updated date and, under them, the **Tags**.
- The card does not change size, and its neighbours do not move.
- With the pointer, the details wait half a second and then blend in, so that moving across a list does not light up every card. Focus, an open menu and a long press show them at once.
- Everything in the bands works as today: the menu opens, the **Tags** are links.
- Moving the pointer away, moving focus out, or touching elsewhere returns the card to normal. While the card's menu is open the details stay.

**Size, title and picture**

- A card is between 200 and 300 pixels tall. Text that would need more is cut off.
- A title shows at most two lines on a card and in the sidebar's notes list; the rest is cut off. The **Note**'s own page shows the whole title.
- A title is at most 100 characters, down from 200. The editor's title field stops at the limit while typing.
- A card shows the first thing its **Note** embeds that can be shown small, at most 100 pixels tall under the title: a picture, the first frame of a video **Asset**, or the stored thumbnail of a YouTube video. Audio is passed over, and so is video linked from another site, because showing a frame of it would contact that site just to draw a list.
- In the List view, where a card is wide, the title keeps the full width and the medium instead fills a square at the left under it, at most 120 pixels a side, with the text to its right. There audio appears as a symbol.

**Where**

- All note cards, in both the List and the Cards view: the user's own note list and the public lists (the **Public Feed**, an **Owner Page**, a **Tag Page**, a **Category Page**).
- A public card has no **Publication State** and no menu; its top band shows the **Note Type**, with the **Owner** and date under it.

**On a touch screen**

- A tap opens the **Note**, as today. A long press shows the details instead and does not open the **Note**.

**Decisions taken with the requester**

- The overlay is two bands, at the top and at the bottom, not a cover over the whole card.
- All cards in both views get the two states.
- Refined while the change was applied, on seeing it: the top band is transparent with its badges at the top edge and the menu level with the title; **Owner** and date moved to the bottom band; the bottom band is light grey, semi-transparent and without a line above it; the details appear after half a second; cards are 200 to 300 pixels tall with no space between title and text; titles are cut after two lines and limited to 100 characters; cards show a picture or video still, as a square beside the text in the List view.

**Assumptions recorded**

- The bottom band lies over the last lines of the text while the details show.
- A **Note** whose title is already longer than 100 characters keeps it, and is refused on its next save until the title is shortened.
- Graphs and diagrams are not shown on cards: the platform cannot render them yet.
- Keyboard focus counts as pointing, so the details and the menu remain reachable without a mouse.
- A long press is about half a second. The browser's own long-press menu is suppressed on a card.
- A card without **Tags** has no bottom band.
- With "reduce motion" set, the bands appear without sliding or fading.
- What a card can show does not change, only when it shows it. The earlier requirements about what cards list (title, **Note Type**, **Owner**, date, summary, **Tags**, and for one's own **Notes** the **Publication State** and the menu) keep holding, with the details state as the place where most of it appears.
- The notes list in the sidebar is not a card list and is unchanged.

**Not in this change**

- A setting to always show the details.
- Changing what the text of a card is, or how long it is.
- The page that displays one **Note**.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `web-client`:
  - `Reveal Card Details` (added): a note card shows only title and text until it is pointed at, focused, or long-pressed; then two bands show **Publication State**, **Note Type**, menu, **Owner**, date and **Tags** without changing the card's size.
  - `Limit Title` (added): the editor's title field stops at 100 characters; cards and the sidebar's notes list show two lines of a title.
  - `Preview Card Picture` (added): a card shows its **Note**'s first picture or video still, as a square beside the text in the List view.
  - `View Owned Note` (changed): the title of a duplicate is cut to 100 characters instead of 200.
- `note-management`:
  - `Create Note` (changed): a title over 100 characters is refused, instead of over 200.

## Impact

- **Web client** (`apps/web`): `NoteCardList` is restructured into a face (title, picture, text) and two overlay bands; pointer, focus and long-press handling; the picture, still or symbol on a card; the editor's title limit. The sidebar's notes list regains its two-line limit, which a conflicting style had switched off.
- **API and shared** (`apps/api`, `packages/shared`): the title limit becomes 100 characters. No other API change.
- **Acceptance Suite** (`acceptance-tests`): new browser scenarios for both states; the page objects that read a card's state, type, date or **Tags**, or open its menu, first bring the card into its details state, so existing scenarios keep their wording.
- **Accessibility**: details are reachable by keyboard; screen readers are given the details regardless of the visual state.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.

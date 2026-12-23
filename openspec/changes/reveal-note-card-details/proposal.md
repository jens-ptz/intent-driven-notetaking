## Why

A note card shows everything at once: the title shares its line with the **Publication State**, the **Note Type** and the `⋮` menu, the **Owner** and the date sit beneath, and the **Tags** take a row at the bottom. In a list of cards most of that is the same from card to card, and it crowds what tells the cards apart: the title and the text. A long title wraps early because a third of its line is taken, and the eye has to skip badges to read.

## What Changes

Every note card gets two states.

**Normal**

- The title, across the full width of the card, and under it the text: the abstract, or the beginning of the **Note**.
- Nothing else: no **Publication State**, no **Note Type**, no menu, no **Owner**, no date, no **Tags**.

**Details** (pointer over the card, or keyboard focus inside it, or a long press on a touch screen)

- A band appears over the title with the **Publication State**, the **Note Type** and the `⋮` menu; directly under it, the **Owner** and the updated date.
- A second band appears at the bottom of the card with the **Tags**.
- The text between the two bands stays readable. The card does not change size, and its neighbours do not move.
- Everything in the bands works as today: the menu opens, the **Tags** are links.
- Moving the pointer away, moving focus out, or touching elsewhere returns the card to normal. While the card's menu is open the details stay.

**Where**

- All note cards, in both the List and the Cards view: the user's own note list and the public lists (the **Public Feed**, an **Owner Page**, a **Tag Page**, a **Category Page**).
- A public card has no **Publication State** and no menu; its top band shows the **Note Type**, with the **Owner** and date under it.

**On a touch screen**

- A tap opens the **Note**, as today. A long press shows the details instead and does not open the **Note**.

**Decisions taken with the requester**

- The overlay is two bands, over the title and at the bottom, not a cover over the whole card.
- All cards in both views get the two states.

**Assumptions recorded**

- While the details show, the band covers the title; the reader has just pointed at that card and the text stays visible.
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

## Impact

- **Web client** (`apps/web`): `NoteCardList` is restructured into a face (title, text) and two overlay bands; pointer, focus and long-press handling; no API change.
- **Acceptance Suite** (`acceptance-tests`): new browser scenarios for both states; the page objects that read a card's state, type, date or **Tags**, or open its menu, first bring the card into its details state, so existing scenarios keep their wording.
- **Accessibility**: details are reachable by keyboard; screen readers are given the details regardless of the visual state.
- **Decisions recorded**: no ADR is expected.
- **Docs and glossary**: no new term.

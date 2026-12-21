## Why

In the Cards view of every **Note** listing, the number of cards per row is chosen from the browser viewport width (1 below `768px`, 2 from `768px`, 3 from `1024px`), not from the width the listing actually has. On desktop the **Sidebar Menu** is a `512px` push menu that is open by default, so at a `1024px` viewport three cards share about `480px` and each card is roughly `149px` wide; at the `1280px` desktop viewport used by the **Acceptance Suite** each card is about `235px`. Cards only reach `300px` from a viewport of about `1476px`. Titles, badges, and tags wrap badly at those widths.

A note card should never be squeezed below `300px` because a neighbour was put on the same row.

## What Changes

- In the Cards view, a row SHALL hold only as many note cards as fit at `300px` or wider each, based on the width available to the listing (so opening or closing the **Sidebar Menu** changes the count).
- A row SHALL never hold more than 3 note cards, as today.
- When the listing is narrower than `300px` (for example a `320px` phone, which leaves `288px`), the listing shows one card per row and the card fills the available width. No card extends past the page.
- Applies to every listing that renders note cards through the shared component: **Public Feed**, **Owner Page**, **Category Page**, tag-filtered public listings, and the signed-in note list.

**Decisions taken with the requester**

- Narrow screens: shrink to fit in a single column rather than force `300px` and scroll sideways.
- During apply: at `320px` the top navigation bar and the notes toolbar already overflow the page today. That is unrelated to note cards and stays out of this change, so the requirement is stated about the cards, not about page scrolling as a whole.
- Wide screens: keep the 3-per-row maximum rather than show 4 where 4 would fit.

**Not in this change**

- The List view, which is already one card per row at full width.
- Card content, typography, the List / Cards switcher, and its persistence.
- The **Sidebar Menu** width or behaviour, and the page's side padding.
- The top navigation bar and the notes toolbar, which overflow a `320px` viewport independently of the cards.
- Any API, shared-package, or database change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-client`:
  - `Lay Out Note Cards` (added): the Cards view never places note cards side by side unless each is at least `300px` wide, never shows more than 3 per row, and falls back to a single card that fits the page when less than `300px` is available.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/NoteCardList.tsx`: replace the viewport-breakpoint column classes of the Cards view with a layout driven by available width.
  - `apps/web/src/styles.css`: one named grid utility holding the column rule.
- **Acceptance Suite** (`acceptance-tests`):
  - New step definitions in `acceptance-tests/step-definitions/web-client.steps.js` and page-object helpers in `acceptance-tests/support/pages/` measuring card widths, cards per row, and whether a card extends past the page, plus a step opening the landing page at an explicit viewport width.
- **Visible change**: at desktop widths with the **Sidebar Menu** open, the Cards view shows 2 wider cards per row where it showed 3 narrow ones (below a viewport of about `1476px`); at `768px`–`1147px` with the sidebar open it shows 1 where it showed 2 or 3.

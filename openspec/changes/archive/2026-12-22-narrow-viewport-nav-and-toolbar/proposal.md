## Why

The top navigation bar and the notes toolbar hold their full width whatever the viewport, so the page scrolls sideways on ordinary devices, not only at an extreme `320px`. Measured in a real browser (Categories enabled):

| Who | Navigation bar needs | Notes toolbar needs | Page scrolls sideways below |
| --- | --- | --- | --- |
| Visitor | `473px` (about `374px` with Categories off) | `336px` | `473px` |
| **Registered User** | `423px` | `443px` | `443px` |
| **Administrator** | `1040px` | `443px` | `1040px` |

A signed-in **Registered User** on a `390px` phone already scrolls sideways, and an **Administrator** does on any tablet and on a `1024px` laptop. This was found while applying `note-card-min-width` and recorded in `docs/follow-ups.md` (item 3) as a visitor-only `320px` issue; measuring showed it is wider.

## What Changes

- On the **Public Feed** and the signed-in note list, the page SHALL NOT scroll horizontally at any viewport width from `320px` upward, for a visitor, a **Registered User**, and an **Administrator**.
- **Navigation bar**: items that do not fit move into one overflow menu, opened by a `⋮` button at the right end of the bar.
  - Below `1280px`: the five administration links move into the menu.
  - Below `640px`: the theme switch, Sign in / Register (visitor) or Sign out (signed in), and the Categories link also move into the menu.
  - The menu button, the Notes brand, and the Public / Private switch always stay in the bar.
  - From `1280px` everything is inline and no overflow button is shown, exactly as today.
- **Notes toolbar** (Note Type filter, New note, List / Cards switcher): the controls wrap onto further lines instead of holding one line wider than the page.

**Decisions taken with the requester**

- Scope: all three roles, from `320px` upward (not only the visitor at `320px`).
- Navigation approach: an overflow menu in the bar, rather than moving items into the **Sidebar Menu** or letting the bar wrap onto several rows.

**Assumption recorded**

- The Categories link joins the overflow menu below `640px`. With it inline, a signed-in bar needs about `360px` and would still overflow at `320px`. Categories are off by default (`VITE_FEATURE_CATEGORIES`).

**Not in this change**

- Other screens. The administration screens (tables) and the note editor may have their own narrow-viewport overflow; they are not measured or fixed here.
- The **Sidebar Menu**, note cards, and the List / Cards switcher's labels.
- Any API, shared-package, or database change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-client`:
  - `Fit Narrow Viewports` (added): on the **Public Feed** and the note list the page never scrolls horizontally from `320px` upward; navigation items that do not fit are reachable from an overflow menu; wide viewports show every item inline with no overflow menu.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/Layout.tsx`: responsive visibility of the navigation items and the new overflow button.
  - New `apps/web/src/components/NavOverflowMenu.tsx`: the `⋮` popover, following the existing `NoteActionsMenu` pattern.
  - `apps/web/src/pages/PublicFeedPage.tsx` and `apps/web/src/pages/NoteListPage.tsx`: the toolbar's right-hand group may shrink and wrap.
- **Acceptance Suite** (`acceptance-tests`):
  - New step definitions in `acceptance-tests/step-definitions/web-client.steps.js` and page-object helpers in `acceptance-tests/support/pages/index.js` for opening the note list at a given width, asserting no horizontal page scroll, and driving the overflow menu.
- **Existing scenarios**: unaffected by design. The suite's default browser viewport is `1280px` wide, where every navigation item stays inline under its current `data-testid`.
- **Docs**: `docs/follow-ups.md` item 3 can be removed once this change is archived.

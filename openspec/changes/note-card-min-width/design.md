## Context

Every listing of **Notes** in the main area is rendered by one component, `NoteCardList` (`apps/web/src/components/NoteCardList.tsx`), used directly by the signed-in note list and through `PublicNoteList` by the **Public Feed**, **Owner Page**, and **Category Page**. Its Cards view sets columns with viewport breakpoints: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.

The listing does not get the whole viewport. `Layout.tsx` wraps pages in `main` (`max-w-7xl`, `px-4`), and from `1024px` the **Sidebar Menu** pushes content aside by `32rem` (`512px`) while open.

### Component view (lightweight C4-inspired, ASCII)

```text
Web client (React SPA, apps/web)
+--------------------------------------------------------------------+
| Layout                                                             |
| +---------------------+  +---------------------------------------+ |
| | Sidebar Menu        |  | main  (max 1280px, 16px side padding) | |
| | 512px push menu     |  |                                       | |
| | (desktop, open by   |  |  Page: Public Feed / Owner Page /     | |
| |  default)           |  |        Category Page / note list      | |
| |                     |  |    |                                  | |
| |                     |  |    v                                  | |
| |                     |  |  NoteCardList  <-- change lives here  | |
| |                     |  |    ul = card grid                     | |
| |                     |  |    li = note card (>= 300px wide)     | |
| +---------------------+  +---------------------------------------+ |
+--------------------------------------------------------------------+
        ^ shrinks "available width"        ^ columns derive from it
```

- The only boundary touched is the `ul` grid inside `NoteCardList`; pages and `Layout` are unchanged.
- "Available width" is the content width of that `ul`, whatever the viewport or sidebar state.
- Assumption: no listing renders note cards outside `NoteCardList` (confirmed by search; the admin pages use tables inside a `Card`, not note cards).

### Available width and resulting columns (gap `16px`)

| Viewport | Sidebar | Available | Today | After |
| --- | --- | --- | --- | --- |
| 320 | drawer | 288 | 1 × 288 | 1 × 288 |
| 390 | drawer | 358 | 1 × 358 | 1 × 358 |
| 768 | drawer | 736 | 2 × 360 | 2 × 360 |
| 1024 | open | 480 | 3 × 149 | 1 × 480 |
| 1280 | open | 736 | 3 × 235 | 2 × 360 |
| 1280 | closed | 1248 | 3 × 405 | 3 × 405 |
| 1536 | open | 992 | 3 × 320 | 3 × 320 |

## Goals / Non-Goals

**Goals:**

- No note card narrower than `300px` whenever at least `300px` is available.
- At most 3 cards per row.
- Below `300px` available: a single card that fits the page. (The top navigation bar and notes toolbar overflow a `320px` viewport on their own today; fixing them is out of scope.)
- Column count follows available width, so toggling the **Sidebar Menu** reflows the grid without JavaScript.

**Non-Goals:**

- Changing the List view, card content, or the switcher.
- Changing `Layout` padding or the **Sidebar Menu** width.
- Introducing a general responsive-grid abstraction for other screens.

## Decisions

### 1. Derive columns from available width with an intrinsic CSS grid

- **Decision**: Replace the breakpoint classes on the Cards-view `ul` with one grid rule:

  ```css
  grid-template-columns: repeat(
    auto-fill,
    minmax(min(100%, max(300px, calc((100% - 2rem) / 3 - 0.5px))), 1fr)
  );
  ```

  - `max(300px, one-third of the row)` is the column floor: once a third of the row exceeds `300px`, the floor grows with it, so a fourth column can never fit (maximum 3).
  - `min(100%, …)` lets the single column shrink below `300px` instead of overflowing.
  - `1fr` stretches the columns to fill the row, so cards are always at least the floor.
  - `2rem` is two `gap-4` gaps; the `0.5px` slack keeps sub-pixel rounding from dropping an exactly-fitting third column.
- **Rationale**: The requirement is about the space the listing has, which only the layout engine knows; this expresses it directly and reacts to the sidebar for free.
- **Alternatives considered**:
  - *Shift the viewport breakpoints* (e.g. 3 columns from `1536px`): rejected, the right breakpoint depends on whether the sidebar is open, so any fixed value is wrong in one state.
  - *Container queries* (`@container` on `main`, `@2xl:grid-cols-2`): workable, but needs a container declaration plus two thresholds that restate the `300px` arithmetic by hand.
  - *`min-width: 300px` on each card*: rejected, the grid would keep 3 columns and overflow horizontally.
  - *Measure with `ResizeObserver` and set columns in React*: rejected, adds state and a render pass for something CSS does natively.

### 2. Keep the rule as a named utility in `styles.css`

- **Decision**: Define it once as a Tailwind v4 `@utility note-card-grid` in `apps/web/src/styles.css` and use `grid note-card-grid gap-4` on the `ul`.
- **Rationale**: The expression is too long and too subtle to read as an inline arbitrary value; a named utility gives it one home and room for a comment explaining the `300px` floor and the 3-column cap.
- **Alternative considered**: inline arbitrary `grid-cols-[…]` class. Rejected for readability.

### 3. Leave the existing `min-w-0` on the `li`

- **Decision**: Keep `min-w-0` on each list item.
- **Rationale**: It stops long unbroken titles from widening a column past its track; the minimum width is enforced by the track, not by the item.

## Risks / Trade-offs

- [Fewer cards per row on common laptop widths with the sidebar open (2 instead of 3 at `1280px`, 1 instead of 3 at `1024px`)] -> Intended consequence of the requirement; closing the **Sidebar Menu** restores 3.
- [The gap value is duplicated between `gap-4` and the `2rem` in the rule] -> Keep both in the same utility so they change together.
- [Sub-pixel rounding at an exact 3-column fit] -> The `0.5px` slack; covered by the sidebar-closed scenario at `1248px` available.
- [Width assertions can race the sidebar's `300ms` transition] -> The step definitions wait for the layout to settle before measuring.

## Migration Plan

Pure client-side styling change; ships with the web client build. Rollback is reverting the two files.

## Open Questions

None. No in-force ADR needs revisiting.

## Why

Visitors now have both curated **Categories** and user-created **Tags**, but jumping between them still
requires navigating back to the separate **Category Index** or **Tag Index** pages, and there is no way to
filter tags by name or narrow a **Tag Page** by combining multiple **Tags**. Adding a persistent left
overlay sidebar with **Categories** and **Tags** tabs, live tag filtering, published note counts, and
multi-tag AND combinations makes the whole philosophy archive effortlessly browsable from any screen.

## What Changes

**Left overlay sidebar with animated hamburger-to-cross toggle.**

- A left-hand **Sidebar Menu** overlays the page body below the sticky header across every screen.
- **Responsive defaults and overlay rules:**
  - **Desktop (`>= 1024px`):** open by default, non-blocking (no scrim), stays open when following links so
    visitors can browse rapidly; closing or reopening is remembered in `localStorage`.
  - **Mobile (`< 1024px`):** closed by default; opening it displays a dimmed backdrop scrim over the body,
    and clicking the scrim, pressing `Escape`, clicking the toggle button, or following a navigation link
    closes the drawer.
- **Animated toggle button:** a header button renders three horizontal bars that smoothly animate into a
  cross (`X`) when the sidebar is open and back into three bars when closed, keeping `aria-expanded` in
  sync.
- Existing header links (`Public feed`, `Categories`, `Tags`) remain in place so the standalone **Category
  Index** and **Tag Index** pages stay reachable as before.

**Two tabs: Categories and Tags (inspired by `alternative-web`).**

- Accessible tablist (`Categories` | `Tags`) with keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`),
  session tab memory (`sessionStorage`, defaulting to `Categories`), and automatic activation of the `Tags`
  tab whenever visiting a **Tag Page**.
- **Categories tab:** lists all live **Categories** alphabetically alongside each **Category**'s count of
  published **Notes** on the **Public Feed**, linking to its **Category Page** and highlighting the active
  category.
- **Tags tab:**
  - Live filter input at the top narrows the visible **Tags** on every keystroke; pressing `Enter` activates
    the first matching **Tag**, and an empty filter result shows a clear no-match message.
  - Lists **Tags** in use on the **Public Feed** sorted by published **Note** count descending (then
    alphabetically), showing 20 at a time with a **Show more** button when unfiltered and all matching
    **Tags** while filtering.

**Published note counts and multi-tag AND combinations.**

- `GET /api/v1/public/categories` and `GET /api/v1/public/tags` include `noteCount` computed strictly from
  **Notes** on the **Public Feed** (published, live, **Owner** neither banned nor deleted), so unpublished
  or hidden **Notes** never inflate counts.
- On a **Tag Page** (`/tags/:name`), selecting additional **Tags** from the **Tags** tab narrows the listed
  **Notes** using AND semantics, persists the combination in the URL (`/tags/:first?with=tag2,tag3`), shows
  selected **Tags** as removable chips (`✕`) with a **Clear all** button, and recomputes the remaining
  co-occurring **Tags** and counts in the sidebar relative to the matched **Notes**. Removing the last chip
  or clicking **Clear all** returns to `/tags`.

**Glossary updates (Code Zone, applied during apply).**

- Add **Sidebar Menu** to `glossary/business.md`.

**Not in this change**

- Combining a **Category** filter with **Tag** filters on the same page.
- Collapsing the desktop sidebar to an icon rail (the sidebar either overlays open or closes completely).
- Region pickers, theme switchers, or language switchers from `alternative-web`.

## Capabilities

### New Capabilities

None. The sidebar and multi-tag combination extend the existing **Tag**, **Category**, and browser
capabilities.

### Modified Capabilities

- `note-categorization`: extends `Read Category Index` so each live **Category** reports its count of
  published **Notes** on the **Public Feed**.
- `note-tagging`: extends `Read Tag Index` with published **Note** counts and extends `Filter by Tag` to
  support combining multiple **Tags** with AND semantics on the **Public Feed**.
- `web-client`: adds `Browse Sidebar Menu` (responsive left overlay drawer, animated hamburger-to-cross
  toggle, **Categories** and **Tags** tabs, live tag filter, paging, counts, and persistence) and `Combine
  Tag Filters` (multi-tag AND narrowing with `?with=...`, removable chips, Clear all, and co-occurring tag
  recomputation on **Tag Pages**).

## Impact

- **Shared types** (`packages/shared`): add `noteCount?: number` (or `PublicTagView` / `PublicCategoryView`
  with `noteCount: number`) for index responses.
- **API** (`apps/api`): add public published-note counts to `GET /api/v1/public/categories` and
  `GET /api/v1/public/tags` using `publicNoteWhere()`; allow `GET /api/v1/public/notes` to filter by
  multiple **Tags** (AND semantics, e.g. `tags=a,b` alongside existing `tag=a`).
- **Web client** (`apps/web`): new `Sidebar` component with animated hamburger-to-cross button in `Layout`,
  **Categories** tab and **Tags** tab with live filter/paging/selected chips, and multi-tag `?with=...`
  support in `TagPage`.
- **Acceptance Suite**: new API and Playwright browser scenarios (including desktop and mobile viewports)
  and updated page objects.
- **Glossary**: one new business term (**Sidebar Menu**).
- **Data**: no database schema change and no migration.

## Context

`apps/web/src/components/Layout.tsx` and `Sidebar.tsx` currently render the left **Sidebar Menu** as a single `w-64` (`16rem` / `256px`) column on both desktop (`>= 1024px`, push menu with `pl-64` on `layout-content`) and mobile (`< 1024px`, overlay drawer with backdrop). Inside the sidebar, `SidebarTagPanel` and `SidebarNotesPanel` sit behind a tab bar (`Tags | Notes` by default, or `Categories | Tags | Notes` when `FEATURES.categories` is enabled in the Public universe).

When browsing or filtering **Notes** by **Tags** on desktop, forcing users to flip between the **Tags** and **Notes** tabs hides the matching **Notes** while picking **Tags** and hides co-occurring **Tags** while stepping through matching **Notes**. Doubling the desktop **Sidebar Menu** width to `32rem` (`512px`) and rendering **Tags** on the left and **Notes** on the right eliminates tab flipping on desktop while preserving the compact single-column tabbed drawer on mobile.

### Component Architecture (C4 Component View — Lightweight ASCII)

```text
+-------------------------------------------------------------------------+
| Layout (apps/web/src/components/Layout.tsx)                             |
|  - tracks isDesktop (min-width: 1024px), isSidebarOpen, universe        |
|  - layout-content: pl-[32rem] when isDesktop && isSidebarOpen, else pl-0|
+------------------------------------+------------------------------------+
                                     | props: isOpen, isDesktop, universe
                                     v
+-------------------------------------------------------------------------+
| Sidebar (apps/web/src/components/Sidebar.tsx)                           |
|  - Desktop (data-layout="split", w-[32rem] = 512px, overflow-hidden):   |
|    +------------------------------------------------------------------+ |
|    | Shared Selected-Tags Bar (visible when selectedTags.length > 0)  | |
|    +--------------------------------+---------------------------------+ |
|    | Left Pane (w-1/2, scroll-y)    | Right Pane (w-1/2, scroll-y)    | |
|    |  - Header "Tags" (or           |  - Header "Notes"               | |
|    |    Categories | Tags tabs      |  - SidebarNotesPanel            | |
|    |    when showCategoriesTab)     |    (showSelectedTags=false)     | |
|    |  - SidebarTagPanel             |                                 | |
|    |    (showSelectedTags=false)    |                                 | |
|    +--------------------------------+---------------------------------+ |
|  - Mobile (data-layout="tabbed", w-64 = 256px, overlay + backdrop):     |
|    +--------------------------------+                                   |
|    | Tabs: [Categories |] Tags|Notes|                                   |
|    | Active panel (showSelectedTags)|                                   |
|    +--------------------------------+                                   |
+-------------------------------------------------------------------------+
```

- **Boundary**: Purely inside `apps/web` (`Layout.tsx`, `Sidebar.tsx`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`); zero backend API or `@notes/shared` changes.
- **Data flow**: Both panes read the same React Query cache (`['public-feed', 'tags', key]` / `['public-feed', '']` in Public; `['my-notes', '']` in Private) and the same `selectedTags` state in `Sidebar.tsx`, so selecting/removing/clearing a **Tag** immediately updates both panes in lockstep.
- **Scrolling**: On desktop, `<aside>` uses `overflow-hidden` and each half-pane uses `min-h-0 flex-1 overflow-y-auto`, so long **Tag** lists and long **Note** lists scroll independently without pushing each other's header or search input out of view.
- **Assumptions**: Desktop split threshold remains the existing `DESKTOP_MEDIA = '(min-width: 1024px)'` (`lg`). No user-resizable splitter is included in this change.

## Goals / Non-Goals

**Goals:**
- Double the desktop **Sidebar Menu** width from `16rem` (`256px`, `w-64`) to `32rem` (`512px`, `w-[32rem]`) and match `layout-content` desktop push padding to `pl-[32rem]`.
- Place the **Notes** list directly to the right of the **Tags** list on desktop (`grid-cols-2 divide-x divide-border`), both visible simultaneously with independent vertical scrolling and sticky/fixed pane headers.
- Hoist the selected-tags chips + **Clear all** bar to a single shared strip above both columns on desktop so selected **Tags** are never duplicated across columns.
- Preserve existing **Categories** behavior when `FEATURES.categories` is `true` in the Public universe by keeping a compact `Categories | Tags` tab switcher in the left pane while keeping **Notes** visible in the right pane.
- Preserve the existing `w-64` (`256px`) single-column tabbed overlay drawer (`Tags | Notes`, or `Categories | Tags | Notes`) on mobile (`< 1024px`).

**Non-Goals:**
- No drag-to-resize sidebar handle or custom persisted width.
- No change to API endpoints, URL structures, `sessionStorage` keys, or `localStorage` open/closed persistence.
- No change to `FEATURES.categories` default (`false`).

## Decisions

### 1. Responsive Layout Split (`isDesktop` + `w-[32rem]` / `pl-[32rem]`)

- **Decision**: Use `isDesktop` (already synchronized with `window.matchMedia('(min-width: 1024px)')` in `Layout.tsx`) together with Tailwind classes `w-64 lg:w-[32rem]` on `<aside id="sidebar">` and `isDesktop && isSidebarOpen ? 'pl-[32rem]' : 'pl-0'` on `layout-content`.
- **Rationale**: Exact 2× width (`16rem` → `32rem`, `256px` → `512px`). Using `w-64 lg:w-[32rem]` avoids any flash of wrong width before JS hydration while `isDesktop` switches the internal DOM between `data-layout="split"` (two panes) and `data-layout="tabbed"` (mobile single-column tabs).
- **Alternative considered**: Keeping CSS-only `hidden lg:grid` to mount both desktop and mobile trees simultaneously. Rejected because duplicate `data-testid` elements (`sidebar-tag-filter`, `sidebar-note-filter`, `sidebar-tag-item`, etc.) would cause ambiguity in DOM queries, accessibility landmarks, and the **Acceptance Suite**.

### 2. Shared Selected-Tags Bar on Desktop vs. Per-Panel Bar on Mobile

- **Decision**: Add `showSelectedTags?: boolean` (default `true`) to both `SidebarTagPanel` and `SidebarNotesPanel`. On desktop (`isDesktop === true`), render a single shared selected-tags bar across the full `512px` width at the top of `<aside>` when `selectedTags.length > 0` (using `data-testid="sidebar-tag-selected"`, `data-testid="sidebar-tag-chip"`, and `data-testid="sidebar-tag-clear"`), and pass `showSelectedTags={false}` to both panels. On mobile (`isDesktop === false`), keep `showSelectedTags={true}` inside each panel.
- **Rationale**: Eliminates duplicate chip lists sitting side-by-side at the same vertical position, maximizes vertical list space in both panes, and reuses the exact existing `sidebar-tag-selected` / `sidebar-tag-chip` / `sidebar-tag-clear` hooks used by `Combine Tag Filters` and `Browse Sidebar Notes`.
- **Alternative considered**: Showing selected chips only inside the left **Tags** pane on desktop. Rejected because when **Categories** is active in the left pane (if `FEATURES.categories` is enabled) or when scanning the right **Notes** pane, a full-width top strip visually anchors both panes to the same active filter.

### 3. Left Pane Tabs When `FEATURES.categories` Is Enabled on Desktop

- **Decision**: On desktop, when `showCategoriesTab` (`FEATURES.categories && universe === 'public'`) is `true`, render the `Categories | Tags` tablist at the top of the left pane (`sidebar-pane-left`) and always render **Notes** in the right pane (`sidebar-pane-right`). When `showCategoriesTab` is `false` (default, and always in Private universe), render no tablist on desktop — instead render matching compact column headers (`Tags` on the left, `Notes` on the right).
- **Rationale**: Preserves 100% compatibility with all existing **Category** sidebar scenarios (`VITE_FEATURE_CATEGORIES=true`) while giving the default configuration and Private universe a clean, zero-tab two-column layout.
- **Fallback for `activeTab` when resizing mobile → desktop**: On desktop, `'notes'` is no longer a left-pane tab (it lives permanently in the right pane), so derive `leftDesktopTab: 'categories' | 'tags'` as `showCategoriesTab && activeTab === 'categories' ? 'categories' : 'tags'`. That way, switching to the **Notes** tab on mobile and resizing to desktop cleanly shows **Tags** on the left and **Notes** on the right.

### 4. Independent Pane Scrolling & DOM Hooks

- **Decision**:
  - Give `<aside>` `data-layout={isDesktop ? 'split' : 'tabbed'}` and `overflow-hidden` on desktop (keeping `overflow-y-auto` on mobile).
  - Wrap the two desktop columns in `<div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-border">`.
  - Left column: `<div data-testid="sidebar-pane-left" className="flex min-h-0 flex-col">` with its header/tabs fixed at top and `<div className="min-h-0 flex-1 overflow-y-auto">` around the active left panel.
  - Right column: `<div data-testid="sidebar-pane-right" className="flex min-h-0 flex-col">` with its `Notes` heading fixed at top and `<div className="min-h-0 flex-1 overflow-y-auto">` around `SidebarNotesPanel`.
- **Rationale**: Clean visual separation, independent scrolling for **Tags** vs. **Notes**, and deterministic geometry verification in Playwright (`notesBox.x >= tagsBox.x + tagsBox.width - 2` and `sidebarBox.width === 512`).

### 5. Acceptance Suite Alignment

- Update `SidebarPage.activeTab()` in `acceptance-tests/support/pages/index.js` so that when no tab bar is rendered on desktop (default `FEATURES.categories = false`), if `sidebar-panel-tags` is visible it returns `'tags'` (keeping `Combine Tag Filters` passing under both `FEATURES.categories = false` and `true`).
- Add `SidebarPage.layout()`, `SidebarPage.sidebarWidth()`, and `SidebarPage.isNotesRightOfTags()` helpers using Playwright `boundingBox()` checks.
- Keep `openNotesTab()` / `the visitor switches to the sidebar notes tab` for mobile scenarios, and add direct desktop steps (`opens {string} from the sidebar notes list`, `clicks show more in the sidebar notes list`, `opens {string} from the private sidebar notes list`, and `the desktop sidebar shows the notes list to the right of the tags list in a double-width menu`).

## Risks / Trade-offs

- **Reduced main-area width on compact 1024px–1200px viewports** -> Mitigation: At `1024px`, `512px` still remains for `<main>` (cards switch cleanly to 1 column via `grid-cols-1 sm:grid-cols-2` / container width, and the hamburger toggle collapses the push menu to `0px` with persisted `localStorage` preference whenever full reading width is desired).
- **Double queries mounted simultaneously on desktop** -> Mitigation: `SidebarTagPanel` and `SidebarNotesPanel` share the exact same TanStack Query keys (`['public-feed', 'tags', selectionKey]` when tags are selected in Public; `['my-notes', '']` in Private), so React Query deduplicates network fetches automatically. On unfiltered Public landing, `api.publicTags()` and `api.publicFeed()` are already fetched by the page/sidebar and cached.

## Migration Plan

Pure frontend layout change — no database migrations, no API changes, instant rollback by reverting the commit.

## Open Questions

None. All in-force ADRs (`0001`, `0003`–`0009`) were reviewed and remain honoured without supersession.

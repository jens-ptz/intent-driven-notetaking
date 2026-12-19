## 1. Acceptance Suite step definitions (acceptance-test-first)

- [x] 1.1 Update `acceptance-tests/support/pages/index.js` (`SidebarPage`) with `layout()`, `sidebarWidth()`, `isNotesRightOfTags()` geometry assertions and a no-tablist desktop fallback in `activeTab()` (returning `'tags'` when `sidebar-panel-tags` is visible without `sidebar-tab-tags`).
- [x] 1.2 Add step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for `the desktop sidebar shows the notes list to the right of the tags list in a double-width menu`, `the visitor opens {string} from the sidebar notes list`, `the visitor clicks show more in the sidebar notes list`, and `{word} opens {string} from the private sidebar notes list`, and verify the new desktop split scenario fails before implementation.

## 2. Double-width desktop split Sidebar Menu (`apps/web`)

- [x] 2.1 Update `apps/web/src/components/Layout.tsx` to widen the desktop push offset on `layout-content` from `pl-64` to `pl-[32rem]` when `isDesktop && isSidebarOpen`.
- [x] 2.2 Add optional `showSelectedTags?: boolean` (default `true`) to `apps/web/src/components/SidebarTagPanel.tsx` and `apps/web/src/components/SidebarNotesPanel.tsx` so selected-tag chips can be hoisted into a single shared bar on desktop without duplication.
- [x] 2.3 Update `apps/web/src/components/Sidebar.tsx` to:
  - Widen `<aside id="sidebar">` to `w-64 lg:w-[32rem]` and set `data-layout={isDesktop ? 'split' : 'tabbed'}`.
  - Render a single shared selected-tags bar (`sidebar-tag-selected`, `sidebar-tag-chip`, `sidebar-tag-clear`) across the top on desktop when `selectedTags.length > 0`.
  - Render two equal, independently scrollable side-by-side panes on desktop (`sidebar-pane-left` with **Tags** heading or `Categories | Tags` tab switcher when `showCategoriesTab` is `true`, and `sidebar-pane-right` with **Notes** heading and `SidebarNotesPanel`).
  - Preserve the existing `w-64` single-column tabbed overlay drawer (`Tags | Notes`, or `Categories | Tags | Notes` when enabled) on mobile (`!isDesktop`).

## 3. Verification and validation

- [x] 3.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [x] 3.2 Run the browser **Acceptance Suite** (`DB_PORT=5434`) for both default `FEATURES.categories = false` (targeting `Browse Sidebar Notes` and `Switch Universe`) and `VITE_FEATURE_CATEGORIES=true` (full `-p web` suite), confirming every scenario passes with zero pending/undefined steps.
- [x] 3.3 Visually verify the 512px split desktop **Sidebar Menu** (Public and Private universes, with and without selected **Tags**) and the 256px mobile tabbed drawer in Playwright.
- [x] 3.4 Run `openspec validate desktop-split-sidebar --type change` and confirm Gherkin extraction + `gherkin-lint` pass with 0 errors.

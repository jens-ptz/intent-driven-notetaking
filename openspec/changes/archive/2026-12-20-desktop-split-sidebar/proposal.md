## Why

On desktop viewports, the left **Sidebar Menu** currently occupies a single 256px column (`w-64`) and hides the **Notes** list behind a separate tab next to **Tags**. When narrowing **Notes** by combining **Tags** and stepping through matching **Notes**, users have to flip back and forth between the **Tags** and **Notes** tabs on desktop even though plenty of horizontal screen space is available.

Doubling the desktop **Sidebar Menu** width (`512px` / `32rem`) and placing the **Notes** list directly to the right of the **Tags** list lets desktop users filter **Tags** on the left and immediately see and open matching **Notes** on the right in one view, while keeping mobile compact as a single-column tabbed drawer.

## What Changes

**Double-width split Sidebar Menu on desktop (`>= 1024px`).**

- Double the desktop **Sidebar Menu** width from `w-64` (`16rem` / `256px`) to `w-[32rem]` (`32rem` / `512px`) and widen the desktop push-layout offset (`layout-content`) from `pl-64` to `pl-[32rem]` when open.
- Render the desktop **Sidebar Menu** as two equal, independently scrollable side-by-side panes separated by a vertical border (`data-layout="split"`):
  - **Left pane (`16rem`)**: **Tags** list (or a **Categories** | **Tags** tab switcher when `FEATURES.categories` is enabled in the Public universe).
  - **Right pane (`16rem`)**: **Notes** list, always visible alongside the **Tags** list with no **Notes** tab click required.
- When one or more **Tags** are selected on desktop, show a single shared selected-tags bar (removable chips + **Clear all**) spanning the top of the **Sidebar Menu** above both panes so the active selection visibly drives both co-occurring **Tags** on the left and matching **Notes** on the right without duplicating the chip list.
- Works identically across both Public and Private universes (public **Tags** + published **Notes** in Public; owner-only **Tags** + owner **Notes** in Private).

**Keep mobile (`< 1024px`) narrow and tabbed.**

- Preserve the existing `w-64` (`256px`) single-column overlay drawer with backdrop (`data-layout="tabbed"`) and the `Tags | Notes` (or `Categories | Tags | Notes` when enabled) tab switcher on mobile viewports.

**Not in this change**

- No backend API changes, database migrations, or shared-package changes.
- No resizable drag handle for custom sidebar widths (fixed 2× split width of `32rem` / `512px` on desktop).
- No change to the hamburger toggle, `localStorage` desktop open/closed persistence, or `FEATURES.categories` default (`false`).

## Capabilities

### New Capabilities

None. Refines the existing browser client sidebar capability.

### Modified Capabilities

- `web-client`:
  - `Browse Sidebar Menu` (modified): updates the requirement wording to reflect the double-width desktop push layout while preserving all existing scenarios.
  - `Browse Sidebar Notes` (modified): specifies that on desktop viewports the **Notes** list is displayed directly to the right of the **Tags** list inside the double-width split **Sidebar Menu** (simultaneously visible without tab switching), adds a layout/geometry scenario and a mobile tabbed-drawer scenario, and updates desktop scenarios to interact directly with the visible **Notes** pane and shared selected-tags bar.
  - `Switch Universe` (modified): updates the desktop Private-universe sidebar scenarios so the owner's **Tags** (left) and **Notes** (right) are immediately visible side-by-side without switching tabs.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/components/Layout.tsx`: update desktop open push offset from `pl-64` to `pl-[32rem]`.
  - `apps/web/src/components/Sidebar.tsx`: widen desktop `<aside>` to `lg:w-[32rem]` (`w-64` on mobile), add `data-layout={isDesktop ? 'split' : 'tabbed'}`, render the shared selected-tags bar above the two independently scrollable columns on desktop, keep `Categories | Tags` tabs in the left pane only when `showCategoriesTab` is true, and keep the single-column tabbed layout on mobile.
  - `apps/web/src/components/SidebarTagPanel.tsx` & `apps/web/src/components/SidebarNotesPanel.tsx`: accept an optional `showSelectedTags?: boolean` prop (default `true`; set to `false` on desktop where the shared top bar renders the selected chips) so selected-tag chips are not duplicated across panes.
- **Acceptance Suite** (`acceptance-tests`):
  - Update `acceptance-tests/support/pages/index.js` (`SidebarPage`) and `acceptance-tests/step-definitions/web-client.steps.js` with geometry/layout assertions (desktop width 2× mobile, **Notes** pane positioned to the right of **Tags** pane) and direct desktop **Notes** pane interaction steps.

## Why

Right now, navigating between views in the web client — especially adding or removing **Tags** to narrow results, or clicking a **Note** in the main list or **Sidebar Menu** — snaps the content area instantaneously with no visual continuity. Adding quick, subtle blend-out / blend-in transitions gives immediate visual feedback that the view or filter changed while keeping navigation feeling fast and unobtrusive.

## What Changes

**Quick blend-out / blend-in page transitions across main views (`<main>`).**

- Introduce a lightweight `PageTransition` component wrapping `<Routes>` inside `App.tsx`, keyed by `${location.pathname}${location.search}` so every navigation and filter change triggers a smooth, fast opacity blend:
  - **Blend out**: `100ms` ease-out opacity fade (`1 -> 0`) on the outgoing view while keeping the sticky header and **Sidebar Menu** steady.
  - **Swap & blend in**: `150ms` ease-out opacity fade (`0 -> 1`) on the incoming view (total ~`250ms`).
- Covers every standard route transition, with explicit focus on:
  - **Adding, combining, removing, or clearing Tags** (Public `/tags/:name?with=...` and Private `/notes?tags=...`, where only `location.search` or the tag route changes).
  - **Selecting a Note** from the main **Public Feed**, **Tag Page**, **My notes** list, or **Sidebar Menu** notes list (including stepping directly from one **Note** to another, `/public/notes/:id` -> `/public/notes/:otherId` and `/notes/:id` -> `/notes/:otherId`).
  - **Switching universes** (`Public` <-> `Private`) and other standard route navigations.
- Handle rapid consecutive clicks gracefully by cancelling any in-flight exit timer and converging cleanly onto the latest destination without getting stuck hidden.

**Subtle blend-in on Sidebar Menu lists when Tag selection changes.**

- Apply a quick `150ms` CSS opacity blend-in to the **Sidebar Menu** **Tags** and **Notes** list containers when the active **Tag** selection or universe changes, so narrowing/widening tags feels cohesive in both the sidebar and main area.

**Accessibility (`prefers-reduced-motion`).**

- When the user's browser or OS sets `prefers-reduced-motion: reduce`, skip the exit timer and disable fade animations so route and tag changes swap immediately.

**Not in this change**

- No new npm animation libraries (`framer-motion`, etc.) — pure React state + CSS transitions/keyframes.
- No backend API, shared-package, or database changes.
- No heavy sliding/zooming choreography — strictly fast, standard opacity blend-out / blend-in.

## Capabilities

### New Capabilities

None. Extends the existing browser client capability.

### Modified Capabilities

- `web-client`:
  - `Animate Page Transitions` (added): specifies quick blend-out / blend-in transitions on route and filter navigation (specifically adding/removing **Tags** and selecting a **Note** from a note list or the **Sidebar Menu**), convergence under rapid navigation, and instant swap under `prefers-reduced-motion: reduce`.

## Impact

- **API / Shared / Database**: None.
- **Web client** (`apps/web`):
  - `apps/web/src/styles.css`: add `@keyframes page-fade-in` and utility classes (`.page-transition-exiting`, `.page-transition-entering`, `.sidebar-list-fade`) with `@media (prefers-reduced-motion: reduce)` overrides.
  - `apps/web/src/components/PageTransition.tsx`: new lightweight wrapper holding `displayLocation` and `stage` (`idle` | `exiting` | `entering`) keyed by `${location.pathname}${location.search}`, exposing `data-testid="page-transition"`, `data-transition-stage`, and `data-transition-key` for deterministic testing.
  - `apps/web/src/App.tsx`: wrap `<Routes location={displayLocation}>` inside `<PageTransition>`.
  - `apps/web/src/components/SidebarTagPanel.tsx` & `apps/web/src/components/SidebarNotesPanel.tsx`: key the list `<ul>` by `${universe}:${selectionKey}` with the `sidebar-list-fade` blend-in class so sidebar lists blend smoothly when tags are added or removed.
- **Acceptance Suite** (`acceptance-tests`):
  - Add browser scenarios for `Animate Page Transitions` verifying the blend-out / blend-in lifecycle when adding/removing **Tags**, when selecting a **Note** from a list or sidebar, and instant swap when `prefers-reduced-motion: reduce` is enabled.

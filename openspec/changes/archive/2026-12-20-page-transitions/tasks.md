## 1. Acceptance Suite step definitions (acceptance-test-first)

- [x] 1.1 Add browser step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for:
  - `Given the browser prefers reduced motion` (`page.emulateMedia({ reducedMotion: 'reduce' })`).
  - `Then the page transition completes for the combined tag view {string} and {string}` (verifies `[data-testid="page-transition"]` updates `data-transition-key` to include both tags, settles at `data-transition-stage="idle"` with `opacity: 1`, and displays the narrowed tag view).
  - `Then the page transition completes for the tag view {string}` (verifies `[data-testid="page-transition"]` updates `data-transition-key` for the widened tag view and settles at `idle`).
  - `Then the page transition completes on the public note page for {string}` (verifies `[data-testid="page-transition"]` settles at `idle` on `/public/notes/:id` showing the note title).
  - `Then the public note page for {string} is shown with reduced-motion instant swap` (verifies `data-reduced-motion="true"` and `data-transition-stage="idle"` on the target note page).

## 2. Page transitions & sidebar blend-in (`apps/web`)

- [x] 2.1 Add `@keyframes page-fade-in` and transition classes (`.page-transition`, `.page-transition-exiting`, `.page-transition-entering`, `.sidebar-list-fade`) with `@media (prefers-reduced-motion: reduce)` overrides to `apps/web/src/styles.css`.
- [x] 2.2 Create `apps/web/src/components/PageTransition.tsx` managing `displayLocation` and `stage` (`idle` | `exiting` | `entering`) keyed by `${location.pathname}${location.search}` (`100ms` exit -> swap -> `150ms` enter), handling rapid consecutive clicks safely, resetting scroll on pathname change, and bypassing animation under `prefers-reduced-motion: reduce`.
- [x] 2.3 Wrap `<Routes location={displayLocation}>` inside `<PageTransition>` in `apps/web/src/App.tsx`.
- [x] 2.4 Add `key={`${universe}:${selectionKey}`}` and `sidebar-list-fade` to the `<ul>` lists in `apps/web/src/components/SidebarTagPanel.tsx` and `apps/web/src/components/SidebarNotesPanel.tsx` so sidebar lists blend smoothly when **Tags** are added or removed.

## 3. Verification and validation

- [x] 3.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [x] 3.2 Run the browser **Acceptance Suite** (`DB_PORT=5434`, targeting `Animate Page Transitions` under default flags and full `VITE_FEATURE_CATEGORIES=true -p web`) and confirm every scenario passes with zero pending/undefined steps.
- [x] 3.3 Run `openspec validate page-transitions --type change` and confirm Gherkin extraction + `gherkin-lint` pass with 0 errors.

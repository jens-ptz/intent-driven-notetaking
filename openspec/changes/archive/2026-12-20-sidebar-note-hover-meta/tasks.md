## 1. Acceptance Suite step definitions (acceptance-test-first)

- [x] 1.1 Add sidebar note metadata inspection helpers (`noteMeta()`, `hoverNote()`) to `SidebarPage` in `acceptance-tests/support/pages/index.js` and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for:
  - `Then the sidebar note {string} hides its metadata until hovered`
  - `When the visitor hovers over the sidebar note {string}`
  - `Then the sidebar note {string} overlays its type {string} and date on the second line`
  - `Then the sidebar note {string} shows its type {string} and date while selected`

## 2. Two-line titles & hover/selected metadata overlay (`apps/web`)

- [x] 2.1 Update `apps/web/src/components/SidebarNotesPanel.tsx` so each note link uses `group relative block min-h-[3.125rem]`, renders the title across up to two lines (`line-clamp-2 leading-snug`), hides `data-testid="sidebar-note-meta"` at rest on unselected rows (`opacity-0`), reveals it on `group-hover`/`group-focus-visible` as a second-line overlay (`absolute inset-x-0 bottom-0 bg-accent ...`), and keeps it always visible (`opacity-100`) on the selected (`isCurrent`) note.

## 3. Verification and validation

- [x] 3.1 Type-check and build `apps/web` (`./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/vite build`).
- [x] 3.2 Run the browser **Acceptance Suite** (`DB_PORT=5434`, targeting the new hover/selection scenario under default flags and full `VITE_FEATURE_CATEGORIES=true -p web`) and confirm all scenarios pass.
- [x] 3.3 Visually verify idle two-line titles, hovered second-line overlay, and selected state on `http://localhost:5273` via Playwright screenshot inspection.
- [x] 3.4 Run `openspec validate sidebar-note-hover-meta --type change` and confirm Gherkin extraction + `gherkin-lint` pass with 0 errors.

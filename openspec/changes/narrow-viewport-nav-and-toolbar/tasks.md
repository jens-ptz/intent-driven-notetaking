## 1. First-time setup — skip this whole section if `acceptance-tests/` already exists

Skipped: `acceptance-tests/` already exists.

## 2. Step definitions — one task per pending step; each = fails for the right reason → implement → passes → commit

Run the suite with `DB_PORT=5434 VITE_FEATURE_CATEGORIES=true` on this machine.

- [x] 2.1 web-client: add page-object helpers in `acceptance-tests/support/pages/index.js` — a `NavigationBar` object that reports whether the document scrolls horizontally (`scrollWidth > clientWidth`, after the layout settles), opens the overflow menu (`nav-overflow-trigger` → `nav-overflow-menu`), lists and chooses its entries by label, reports whether the trigger is visible, and reports whether an inline control with a given label is visible in the bar
- [x] 2.2 web-client: `When {word} opens her/his note list on a {int} pixel wide viewport` (signs the person in, sets the viewport, opens `/notes`) — red → green → commit
- [x] 2.3 web-client: `Then the page does not scroll horizontally` — red → green → commit
- [x] 2.4 web-client: `When the visitor opens the navigation overflow menu` and `When {word} opens the navigation overflow menu` — red → green → commit
- [x] 2.5 web-client: `Then the navigation overflow menu offers {string} and {string}` and `Then the navigation overflow menu offers {string}, {string}, {string} and {string}` — red → green → commit
- [x] 2.6 web-client: `Then the navigation overflow menu offers the theme switch` — red → green → commit
- [x] 2.7 web-client: `When the visitor chooses {string} from the navigation overflow menu` and `When {word} chooses {string} from the navigation overflow menu` (opens the menu if closed) — red → green → commit
- [x] 2.8 web-client: `Then the sign-in page is shown` and `Then the moderation queue screen is shown` (reuse existing page objects) — red → green → commit
- [x] 2.9 web-client: `Then the navigation bar shows {string} inline` and `Then no navigation overflow menu is offered` — red → green → commit

Implementation that turns the steps green (code zone, `apps/web`):

- [x] 2.10 Create `apps/web/src/components/NavOverflowMenu.tsx` following `NoteActionsMenu` (design decisions 2 and 3): trigger `nav-overflow-trigger`, panel `nav-overflow-menu` mounted only while open, entries under `nav-menu-*` test ids, closes on outside pointer-down, Escape, and after choosing an entry
- [x] 2.11 In `apps/web/src/components/Layout.tsx`, apply the visibility classes from design decision 1 to the inline items and render `NavOverflowMenu` at the right end of the bar with the entries for the current role, reusing the existing link targets and the `signOut` handler
- [x] 2.12 In `apps/web/src/pages/PublicFeedPage.tsx` and `apps/web/src/pages/NoteListPage.tsx`, replace `shrink-0` with `min-w-0 max-w-full` on the toolbar's right-hand group (design decision 4)
- [x] 2.13 Measure the signed-in bar at `320px`; if it exceeds the `288px` available, tighten the brand's right margin until the `320px` scenarios pass — measured: the bar ends exactly at the `304px` inner edge for all three roles, so no margin change was needed

## 3. Completion

- [x] 3.1 Type-check and build `apps/web`
- [x] 3.2 Run the full **Acceptance Suite**: every scenario passes, zero pending/undefined steps, HTML report generated
- [x] 3.3 Visually check the navigation bar and toolbar at 320, 390, 768, 1024, and 1280 pixel viewports as a visitor, a **Registered User**, and an **Administrator**, with the overflow menu open and closed, in light and dark theme
- [x] 3.4 Run `openspec validate narrow-viewport-nav-and-toolbar --type change` and `extract-gherkin` + `gherkin-lint` before archive
- [x] 3.5 Remove item 3 from `docs/follow-ups.md` (code zone, its own commit)

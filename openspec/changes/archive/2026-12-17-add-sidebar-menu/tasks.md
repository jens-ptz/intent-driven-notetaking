Ordering follows `spec-as-source`: no implementation task exists on its own. Each task in section 2
takes one step definition (or one tightly parameterized family of them) from undefined to passing -
**fails for the right reason -> implement the smallest thing that satisfies it -> passes -> commit** -
so the production code arrives inside the step task that demands it.

Zone discipline: every `openspec/` edit is **Specs Zone** work and is committed separately from
**Code Zone** work. `tasks.md` itself is exempt and may be ticked from either zone. Before task 1.1,
this change's proposal artifacts (and the `add-categories` archive) must already be committed on
`develop`.

## 1. Preparation - `acceptance-tests/` already exists, so there is no first-time setup

- [x] 1.1 Confirm the starting point: `git status` is clean, the `add-sidebar-menu` proposal is on `develop`, and the 162 existing scenarios pass before anything changes
- [x] 1.2 Add **Sidebar Menu** to `glossary/business.md` - commit
- [x] 1.3 Confirm the baseline for this change: a cucumber dry run lists the 10 new scenarios (172 total) with their new steps undefined and no existing step ambiguous

## 2. Step definitions - each one: red -> green -> commit

### 2.1 note-categorization & note-tagging - Public published-note counts and multi-tag AND filter (API profile)

- [x] 2.1.1 note-categorization: `the category index reports {int} published note(s) for "X"` - red -> green -> commit. Brings optional `noteCount` on `CategoryView` (`packages/shared`) and `publicNoteWhere()` count in `CategoriesRepository` / `GET /api/v1/public/categories` (design D1)
- [x] 2.1.2 note-tagging: `the tag index reports {int} published note(s) for "X"` - red -> green -> commit. Brings optional `noteCount` on `TagView` (`packages/shared`) and `publicNoteWhere()` count in `TagsService.listPublic()` / `GET /api/v1/public/tags` (design D1)
- [x] 2.1.3 note-tagging: `Priya owns a published note titled "X" tagged "Y" and "Z"` and `a visitor browses the public feed filtered by the tags "X" and "Y"` - red -> green -> commit. Brings comma-separated `tags` AND filtering on `GET /api/v1/public/notes` (design D2)

### 2.2 web-client - Responsive overlay Sidebar Menu, animated hamburger-to-cross toggle, tabs, filter & paging (browser profile)

- [x] 2.2.1 web-client: `a visitor opens the landing page on a desktop viewport`, `the sidebar menu is open and the menu button shows a cross`, `the visitor toggles the sidebar menu button`, `the sidebar menu is closed and the menu button shows three lines`, `the visitor reloads the page`, `the sidebar menu is still closed` - red -> green -> commit. Brings sticky header, animated 3-lines-to-cross toggle button, fixed left overlay `Sidebar`, desktop open-by-default + `localStorage` persistence, and `SidebarPage` page object (design D3)
- [x] 2.2.2 web-client: `a visitor opens the landing page on a mobile viewport`, `the sidebar menu is closed`, `the sidebar menu is open with a backdrop`, `the visitor follows the category "X" in the sidebar` - red -> green -> commit. Brings mobile closed-by-default drawer, dimmed backdrop scrim, Escape/backdrop/link auto-close, and Categories tab with counts (design D3, D4)
- [x] 2.2.3 web-client: `the sidebar categories tab shows "X"`, `the visitor switches to the sidebar tags tab`, `the visitor filters sidebar tags by "X"`, `the sidebar tags list shows "X"`, `the sidebar tags list does not show "X"`, `the sidebar tags list reports no matching tags` and `the visitor filters sidebar tags by "X" and presses Enter` - red -> green -> commit. Brings accessible `Categories`/`Tags` tabs with session memory and `SidebarTagPanel` live filter + Enter-to-open (design D4)
- [x] 2.2.4 web-client: `21 distinct published tags exist where "X" appears on 2 published notes`, `"X" is the first tag in the sidebar with count 2`, `the sidebar tags list shows 20 tags with a show more control`, `the visitor clicks show more in the sidebar tags tab`, `the sidebar tags list shows 21 tags` - red -> green -> commit. Brings count-descending tag sort and 20-item **Show more** paging (design D4)

### 2.3 web-client - Multi-tag AND combinations on Tag Pages (browser profile)

- [x] 2.3.1 web-client: `a visitor opens the tag page of "X" on a desktop viewport`, `the sidebar tags tab is active with selected chip "X"`, `the visitor selects the tag "X" in the sidebar` and `the sidebar tags tab shows selected chips "X" and "Y"` - red -> green -> commit. Brings `?with=` multi-tag support in `TagPage`, shared React Query cache, selected tag chips, and co-occurring tag recomputation in `SidebarTagPanel` (design D4)
- [x] 2.3.2 web-client: `a visitor opens the combined tag page for "X" with "Y" on a desktop viewport`, `the visitor removes the tag chip "X" in the sidebar`, `the visitor clears all selected tags in the sidebar` and `the tag index page is shown` - red -> green -> commit. Brings removable tag chips and **Clear all** navigation back to `/tags` (design D4)

## 3. Completion

- [x] 3.1 Run the full **Acceptance Suite** (`pnpm test:acceptance`): all 172 scenarios pass (162 existing, 10 new), zero pending or undefined steps, HTML report generated
- [x] 3.2 Run `pnpm typecheck`, `pnpm build` and `pnpm lint:specs` with zero errors
- [x] 3.3 Update `README.md`'s "How the platform behaves" section with the left **Sidebar Menu** and multi-tag filtering - commit
- [x] 3.4 Run `openspec validate add-sidebar-menu --type change --strict` (confirming `openspec validate add-sidebar-menu --type change` passes cleanly) before archive

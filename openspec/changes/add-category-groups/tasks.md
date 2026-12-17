Ordering follows `spec-as-source`: no implementation task exists on its own. Each task in section 2
takes one step definition (or one tightly parameterized family of them) from undefined to passing -
**fails for the right reason -> implement the smallest thing that satisfies it -> passes -> commit** -
so the production code arrives inside the step task that demands it.

Zone discipline: every `openspec/` edit is **Specs Zone** work and is committed separately from
**Code Zone** work. `tasks.md` itself is exempt and may be ticked from either zone. Before task 1.1,
this change's proposal artifacts (and the `add-sidebar-menu` archive) must already be committed on
`develop`.

## 1. Preparation - `acceptance-tests/` already exists, so there is no first-time setup

- [x] 1.1 Confirm the starting point: `git status` is clean, the `add-category-groups` proposal is on `develop`, and the 172 existing scenarios pass before anything changes
- [x] 1.2 Add **Category Group** to `glossary/business.md` - commit
- [x] 1.3 Confirm the baseline for this change: a cucumber dry run lists the 7 new scenarios (179 total) with their new steps undefined and no existing step ambiguous

## 2. Step definitions - each one: red -> green -> commit

### 2.1 note-categorization & platform-foundation - Category Group schema, API CRUD, ordering & seed (API profile)

- [ ] 2.1.1 note-categorization: `its category group is "X"`, `Hans creates the category "X" in group "Y" with description "Z"`, `Hans tries to create the category "X" in group "Y"` and `Hans moves the category "X" to group "Y" with sort order {int}` / `the category "X" belongs to group "Y" with sort order {int}` - red -> green -> commit. Brings `CategoryGroup` enum + `group` & `sort_order` columns in Prisma schema & additive backfill migration (design D1), shared types (`packages/shared`), and validation/persistence in `CategoriesService` & `CategoriesRepository` (D2)
- [ ] 2.1.2 note-categorization: `Hans creates the category "X" in group "Y" with sort order {int}` - red -> green -> commit. Verifies `sortOrder` ascending then `name` ascending ordering in `GET /api/v1/public/categories` (D2)
- [ ] 2.1.3 platform-foundation: `"X" belongs to group "A", "Y" to "B" and "Z" to "C"` and `the seeded periods are ordered chronologically from "Ancient Philosophy" to "Contemporary Philosophy"` - red -> green -> commit. Brings grouped & chronologically ordered 22 philosophy **Categories** in `apps/api/prisma/seed.ts` (D1)

### 2.2 web-client - Grouped Categories in Sidebar Menu, Category Index, Note Editor and Admin screen (browser profile)

- [ ] 2.2.1 web-client: `Hans opens the categories administration screen and creates "X" in group "Y" with description "Z"` and `"X" is shown under group "Y" in the categories administration list` - red -> green -> commit. Brings Group column and group `<select>` controls in `AdminCategoriesPage` (design D3)
- [ ] 2.2.2 web-client: `the category index shows "X" under "Y"` - red -> green -> commit. Brings `groupCategories()` helper and grouped **Subjects → Regions → Periods** sections in `CategoriesPage` and `NoteEditorPage` (D3)
- [ ] 2.2.3 web-client: `the sidebar shows category group headings "Subjects", "Regions" and "Periods" in that order`, `the sidebar group "X" lists "Y"` and `the sidebar group "X" lists "Y" before "Z"` - red -> green -> commit. Brings grouped **Subjects → Regions → Periods** sections in `Sidebar` **Categories** tab (D3)

## 3. Completion

- [ ] 3.1 Run the full **Acceptance Suite** (`pnpm test:acceptance`): all 179 scenarios pass (172 existing, 7 new), zero pending or undefined steps, HTML report generated
- [ ] 3.2 Run `pnpm typecheck`, `pnpm build` and `pnpm lint:specs` with zero errors
- [ ] 3.3 Apply the additive migration (`prisma migrate deploy`) to the local development database (`notes-db`) and verify all 22 philosophy **Categories** are backfilled into **Subjects** (10), **Regions** (6) and **Periods** (6, chronological) while preserving all existing **Notes** and **Tags**
- [ ] 3.4 Update `README.md` with grouped **Categories** (**Subjects**, **Regions**, **Periods**) - commit
- [ ] 3.5 Run `openspec validate add-category-groups --type change` before archive

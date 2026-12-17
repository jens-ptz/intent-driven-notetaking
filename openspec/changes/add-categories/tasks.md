Ordering follows `spec-as-source`: no implementation task exists on its own. Each task in section 2
takes one step definition (or one tightly parameterized family of them) from undefined to passing -
**fails for the right reason -> implement the smallest thing that satisfies it -> passes -> commit** -
so the production code arrives inside the step task that demands it.

Zone discipline: every `openspec/` edit is **Specs Zone** work and is committed separately from
**Code Zone** work. `tasks.md` itself is exempt and may be ticked from either zone. Before task 1.1,
this change's proposal artifacts must already be committed on `main`.

## 1. Preparation - `acceptance-tests/` already exists, so there is no first-time setup

- [ ] 1.1 Confirm the starting point: `git status` is clean, the `add-categories` proposal is on `main`, and `pnpm test:acceptance` passes the 121 existing scenarios before anything changes
- [ ] 1.2 Update `glossary/business.md` (add **Category**, **Category Index**, **Category Page**; update **Note**, **Tag** and **Tag Page**) and `glossary/technical.md` (add **Category Slug**) - commit
- [ ] 1.3 Confirm the baseline for this change: a cucumber dry run lists the 41 new scenarios (162 total) with their new steps undefined and no existing step ambiguous

## 2. Step definitions - each one: red -> green -> commit

### 2.1 note-categorization - Administrator Category CRUD, slug derivation and Soft Delete (API profile)

- [ ] 2.1.1 note-categorization: `Hans creates the category "X" with description "Y"`, `the category "X" exists with slug "Y"` and `its description is "Y"` - red -> green -> commit. Brings the `categories` and `note_categories` Prisma schema and additive migration with `categories_slug_live_key` partial unique index (design D1), `acceptance-tests/support/database.js` `truncateAll` update (D6), shared category DTOs/constants/error codes (`packages/shared`), `deriveCategorySlug` (D2), and `POST`/`GET /api/v1/admin/categories` (D3)
- [ ] 2.1.2 note-categorization: `the category "X" exists`, `Hans tries to create the category "X"` and `category creation is refused because the category already exists` - red -> green -> commit. Verifies live-row **Category Slug** uniqueness (409 `CATEGORY_TAKEN`)
- [ ] 2.1.3 note-categorization: `Hans tries to create a category with a name of 65 characters` and `category creation is refused because the category is invalid` - red -> green -> commit. Verifies invalid characters and 64-character name validation (400 `INVALID_CATEGORY`)
- [ ] 2.1.4 note-categorization: `Hans renames the category "X" to "Y" with description "Z"` - red -> green -> commit. Brings `PATCH /api/v1/admin/categories/:id` (D3)
- [ ] 2.1.5 note-categorization: `Hans deletes the category "X"`, `the category "X" existed and was deleted by Hans` and `platform-foundation` `"X" is absent from the administrator category list` - red -> green -> commit. Brings `DELETE /api/v1/admin/categories/:id` **Soft Delete** (D1, D3) releasing the **Category Slug** for reuse

### 2.2 note-categorization, note-publication & platform-administration - Attaching, replacing, re-moderating and guarding Categories (API profile)

- [ ] 2.2.1 note-categorization: `Priya creates a note with no categories`, `Priya creates a note titled "X" categorized as "Y" and "Z"`, `the note carries no categories` and `the note carries the categories "X" and "Y"` - red -> green -> commit. Brings `categoryIds` on `POST /api/v1/notes`, live-category validation, and live-filtered `categories` projection in `NotesRepository` and `note.view.ts` (D1, D3)
- [ ] 2.2.2 note-categorization: `Priya tries to create a note with an unknown category`, `Priya tries to create a note using that deleted category` and `note writing is refused because the category is invalid` - red -> green -> commit
- [ ] 2.2.3 note-categorization: `Priya owns a note categorized as "X" and "Y"`, `Priya owns a note categorized as "X"`, `Priya updates the note with only the category "X"`, `Priya updates the note with no categories` and `the note carries only the category "X"` - red -> green -> commit. Brings full-set replacement of `categoryIds` on `PATCH /api/v1/notes/:id` (D3)
- [ ] 2.2.4 note-publication: `Priya owns a published note titled "X" categorized as "Y"`, `"X" is still listed on the public feed`, `Priya's note "X" carries no categories` and `the visitor sees its category "X"` - red -> green -> commit. Brings re-moderation on `categoryIds` change (ADR-0005), ensures admin rename/delete does not unpublish **Notes**, and exposes live **Categories** on `PublicNoteView`
- [ ] 2.2.5 platform-administration: `Hans replaces its categories with "X" as an administrator` - red -> green -> commit. Verifies admin note update uses the same `categoryIds` replacement and re-moderation path
- [ ] 2.2.6 platform-administration: `Priya tries to create the category "X"`, `Priya tries to rename the category "X" to "Y"`, `Priya tries to delete the category "X"` and `a visitor tries to create the category "X"` - red -> green -> commit. Verifies `AdminCategoriesController` guard rules (403 / 401)

### 2.3 note-categorization - Filtering, Category Index and Category Page (API profile)

- [ ] 2.3.1 note-categorization: `Priya owns a note titled "X" categorized as "Y"`, `Priya lists her notes filtered by the category "X"`, `she sees only the note titled "X"`, `a visitor browses the public feed filtered by the category "X"` and `only the note titled "X" is listed` - red -> green -> commit. Brings `?category=<slug>` filtering on `GET /api/v1/notes`, `GET /api/v1/public/notes` and `GET /api/v1/admin/notes` (D3)
- [ ] 2.3.2 note-categorization: `the category "X" exists with no notes`, `a visitor with no account reads the category index`, `the category index lists "X" before "Y"`, `"X" is listed in the category index` and `"X" is absent from the category index` - red -> green -> commit. Brings `GET /api/v1/public/categories` (D3)
- [ ] 2.3.3 note-categorization: `Priya owns a private note titled "X" categorized as "Y"`, `Priya owns a pending note titled "X" categorized as "Y"`, `Priya is banned and owns a published note titled "X" categorized as "Y"`, `a visitor with no account reads the category page for "X"`, `the category page is for "X"`, `the category page lists no notes`, `a visitor with no account tries to read the category page for "X"` and `the visitor is told no such category exists` - red -> green -> commit. Brings `GET /api/v1/public/categories/:slug/notes` built on `publicNoteWhere()` (D3)

### 2.4 platform-foundation - Idempotent Philosophy Category seeding (API profile)

- [ ] 2.4.1 platform-foundation: `22 philosophy categories exist`, `the category index includes "X", "Y" and "Z"`, `an initialized platform holding the seeded categories` and `21 live categories exist` - red -> green -> commit. Brings `seedCategories()` with the 22 curated philosophy **Categories** in `apps/api/prisma/seed.ts` (D4)

### 2.5 web-client - Admin Categories page, Note editor picker, Category Index and Category Page (browser profile)

- [ ] 2.5.1 web-client: update `he is offered the moderation queue, the account list, all notes and categories` and implement `Hans opens the categories administration screen and creates "X" with description "Y"`, `Hans opens the categories administration screen and renames "X" to "Y" with description "Z"`, `Hans opens the categories administration screen and deletes "X"`, `"X" is shown in the categories administration list` and `"X" is no longer shown in the categories administration list` - red -> green -> commit. Brings `/admin/categories` (`AdminCategoriesPage`), its navigation entry in `Layout.tsx`, client API methods and its page object (D5)
- [ ] 2.5.2 web-client: `Priya selects the categories "X" and "Y"` and `the note is shown with the categories "X" and "Y"` - red -> green -> commit. Brings the multi-select **Category** picker in `NoteEditorPage` and shared `CategoryList` component (D5)
- [ ] 2.5.3 web-client: `the category "X" exists with description "Y"`, `a visitor with no account opens the category index from the navigation`, `"X" is offered in the category index` and `a visitor follows "X" in the category index` - red -> green -> commit. Brings public `/categories` (`CategoriesPage`), its top-bar navigation entry and its page object (D5)
- [ ] 2.5.4 web-client: `a visitor opens "X" and follows its category "Y"`, `a visitor opens the category page of "X"`, `the category page of "X" is shown`, `the category page shows "X"`, `the category page shows "X" and "Y"`, `the category page does not show "X"`, `the category page reports that no published note carries the category`, `no category uses the slug "X"` and `the category page reports that the category does not exist` - red -> green -> commit. Brings `/categories/:slug` (`CategoryPage`), linked **Categories** on `PublicNotePage`, and its page object (D5)

## 3. Completion

- [ ] 3.1 Run the full **Acceptance Suite** (`pnpm test:acceptance`): all 162 scenarios pass (121 existing, 41 new), zero pending or undefined steps, HTML report generated
- [ ] 3.2 Run `pnpm typecheck`, `pnpm build` and `pnpm lint:specs` with zero errors
- [ ] 3.3 Apply the migration and idempotent seed to the local development database (`pnpm migrate && pnpm seed`) and verify existing **Notes** and **Tags** remain intact alongside the 22 new philosophy **Categories**
- [ ] 3.4 Update `README.md`'s "How the platform behaves" section with **Categories**, the **Administrator** **Categories** screen, **Category Index** and **Category Pages** - commit
- [ ] 3.5 Run `openspec validate add-categories --type change --strict` (noting the repository's known fenced-Gherkin format warnings under `--strict`, and confirming `openspec validate add-categories --type change` passes cleanly) before archive

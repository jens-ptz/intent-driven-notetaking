## Why

With 22 philosophy **Categories** covering contemporary branches, regional/non-Western traditions, and
Western historical periods, a single alphabetical list mixes unrelated axes (*Aesthetics*, *African
Philosophy*, *Ancient Philosophy*) and sorts historical periods alphabetically instead of chronologically.
Grouping **Categories** into **Subjects**, **Regions**, and **Periods** makes the **Sidebar Menu**,
**Category Index**, and **Note** editor immediately scannable while keeping historical periods in
chronological order.

## What Changes

**Fixed Category Group and sort order on Category.**

- Every **Category** carries a **Category Group** chosen from three domain values—`SUBJECTS` (**Subjects**),
  `REGIONS` (**Regions**), and `PERIODS` (**Periods**)—defaulting to `SUBJECTS` when omitted on creation
  (so existing API callers remain backwards compatible).
- Every **Category** also carries an integer `sortOrder` (default `0`). Within each **Category Group**,
  **Categories** order by `sortOrder` ascending, then display name ascending, so **Periods** appear in
  chronological order (*Ancient → Medieval → Renaissance → Early Modern → 19th-Century → Contemporary*)
  while **Subjects** and **Regions** stay alphabetical.
- **Administrators** set or change a **Category**'s **Category Group** (and optional `sortOrder`) via
  `POST`/`PATCH /api/v1/admin/categories` and the `/admin/categories` management screen. Supplying an
  unknown **Category Group** is refused.

**Backfill migration and updated philosophy seed.**

- An additive Prisma migration adds `CategoryGroup` (`SUBJECTS`, `REGIONS`, `PERIODS`), `group` (default
  `'SUBJECTS'`), and `sort_order` (default `0`) to `categories`, and backfills the 22 existing philosophy
  **Categories** in place without affecting any **Account**, **Note**, or **Tag**:
  - **Subjects (10, alphabetical):** Aesthetics, Epistemology, Ethics, Logic, Metaphysics, Philosophy of
    Language, Philosophy of Mind, Philosophy of Religion, Philosophy of Science, Political Philosophy.
  - **Regions (6, alphabetical):** African Philosophy, Buddhist Philosophy, Chinese Philosophy, Indian
    Philosophy, Islamic Philosophy, Japanese Philosophy.
  - **Periods (6, chronological `sortOrder` 1–6):** Ancient Philosophy, Medieval Philosophy, Renaissance
    Philosophy, Early Modern Philosophy, 19th-Century Philosophy, Contemporary Philosophy.
- `seedCategories()` in `prisma/seed.ts` assigns the same groups and chronological `sortOrder` values for
  fresh initializations.

**Grouped Category presentation across the web client.**

- **Sidebar Menu** **Categories** tab, **Category Index** (`/categories`), and the **Note** editor’s
  multi-select **Category** picker all display **Categories** under the headings **Subjects**, **Regions**,
  and **Periods** (in that order, omitting any empty group).
- The **Administrator** **Categories** screen (`/admin/categories`) displays each **Category**'s **Category
  Group** and offers a group selector in both the create form and the inline edit row.

**Glossary updates (Code Zone, applied during apply).**

- Add **Category Group** to `glossary/business.md`.

**Not in this change**

- Admin-created arbitrary groups or nested sub-categories.
- Group-level landing pages (e.g., `/categories/group/periods`).

## Capabilities

### New Capabilities

None. Category grouping extends the existing **Category**, platform initialization, and browser
capabilities.

### Modified Capabilities

- `note-categorization`: extends `Manage Categories` (group and `sortOrder` on create/edit, defaulting
  group to `SUBJECTS`, refusing invalid groups) and `Read Category Index` (exposing `group` and `sortOrder`,
  ordering within groups by `sortOrder` asc then name asc).
- `platform-foundation`: extends `Seed Categories` so the 22 seeded philosophy **Categories** belong to
  **Subjects** (10), **Regions** (6), and **Periods** (6, chronological).
- `web-client`: extends `Browse Sidebar Menu`, `Read Category Index`, `Edit Note`, and `Manage Categories`
  to display and edit **Category Groups** across all four screens.

## Impact

- **Database & Seed** (`apps/api/prisma`): additive migration adding enum `CategoryGroup` and columns
  `group` and `sort_order` on `categories`, plus SQL backfill for the 22 philosophy categories; updated
  `seed.ts`. Existing **Accounts**, **Notes**, **Tags**, and **Categories** are preserved.
- **Shared types** (`packages/shared`): `CATEGORY_GROUPS`, `CategoryGroup`, `CATEGORY_GROUP_LABELS`, and
  `group` / `sortOrder` on `CategoryView` and `CategoryWriteRequest`.
- **API** (`apps/api`): validate and persist `group` and `sortOrder` in `CategoriesService` /
  `CategoriesRepository` / DTOs, and sort live categories consistently (`sortOrder` asc, `name` asc).
- **Web client** (`apps/web`): shared grouping helper (`groupCategories`) used by `Sidebar`,
  `CategoriesPage`, and `NoteEditorPage`, plus group column and `<select>` controls on
  `AdminCategoriesPage`.
- **Acceptance Suite**: new API and browser scenarios covering group assignment, chronological ordering of
  **Periods**, and grouped rendering in the **Sidebar Menu**, **Category Index**, **Note** editor, and admin
  screen.
- **Glossary**: one new business term (**Category Group**).

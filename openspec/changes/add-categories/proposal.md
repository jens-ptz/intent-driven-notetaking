## Why

**Tags** are created freely by any **Registered User**, so they grow unboundedly and reflect individual
habits rather than a shared domain taxonomy. For a philosophy note-taking platform, readers and authors
also need a small, curated set of **Categories**—managed exclusively by **Administrators**—that gives
clear structure to the domain across Western historical periods, contemporary branches of philosophy,
and non-Western philosophical traditions.

## What Changes

**Admin-curated Categories as a flat taxonomy.**

- A **Category** has an autoincrement integer identifier, a human-readable display name (trimmed, 1 to 64
  characters), a derived unique **Category Slug** (lowercase ASCII letters, digits and hyphens, unique
  among **Live Rows**), and an optional short description (up to 300 characters).
- **Categories** form a flat list with no nesting or parent-child hierarchy, designed around a small
  curated scale (normally at most ~40 **Categories**, with no artificial hard rejection at 41).
- Only an **Administrator** may create, edit (rename or update the description of), or delete a
  **Category**. Deleting a **Category** applies a **Soft Delete** (ADR-0004): existing **Notes** stay
  intact and published **Notes** stay on the **Public Feed**, the deleted **Category** disappears from
  all lists, pickers, public pages and note views, and its **Category Slug** is released for reuse.

**Attaching Categories to Notes.**

- A **Note** may carry `0..n` live **Categories**, optional on all **Notes**, and a **Category** may be
  attached to `0..n` **Notes**. Updating a **Note** with a **Category** list replaces its whole
  **Category** set, just like **Tags**.
- **Registered Users** select from existing live **Categories** when creating or editing **Notes**;
  supplying an unknown or soft-deleted **Category** identifier is refused.
- Changing a published **Note**'s **Categories** returns it to pending moderation (ADR-0005), keeping
  the rule that what is public—including under which **Category Pages** it appears—is always what was
  approved. An **Administrator** renaming or soft-deleting a **Category** itself does not unpublish
  **Notes**.

**Admin management screen and public browsing.**

- A new **Administrator** screen (`/admin/categories`, linked in the administration navigation) lists
  all live **Categories** and lets an **Administrator** create, edit and soft-delete them.
- A public **Category Index** (`/categories`, linked in the public top navigation) lists every live
  **Category** alphabetically with its description—including **Categories** that have no published
  **Note** yet, because **Categories** are admin-curated domain structure rather than private user
  labels.
- A public **Category Page** (`/categories/:slug`) shows one live **Category**'s name, description and
  every **Note** on the **Public Feed** that carries it. An empty live **Category** shows an empty-state
  message; an unknown or soft-deleted **Category Slug** reports that the page does not exist.
- Published **Notes** display their **Categories** as links to each **Category Page**.
- Both the **Public Feed** and a **Registered User**'s own note list accept a `category` filter (by
  **Category Slug**), preparing the API for a future side-menu filter UI.

**Idempotent seeding of 22 Philosophy Categories.**

- Platform initialization (`pnpm seed`) idempotently seeds 22 curated philosophy **Categories**
  alongside the **Seed Administrator**:
  - *Western historical periods (6)*: Ancient Philosophy, Medieval Philosophy, Renaissance Philosophy,
    Early Modern Philosophy, 19th-Century Philosophy, Contemporary Philosophy.
  - *Branches of contemporary philosophy (10)*: Metaphysics, Epistemology, Ethics, Logic, Political
    Philosophy, Aesthetics, Philosophy of Mind, Philosophy of Language, Philosophy of Science,
    Philosophy of Religion.
  - *Non-Western philosophies (6)*: Indian Philosophy, Chinese Philosophy, Buddhist Philosophy,
    Islamic Philosophy, Japanese Philosophy, African Philosophy.
- Seeding inserts a default **Category** only when no row (live or soft-deleted) already holds its
  **Category Slug**, so re-running `pnpm seed` preserves existing **Notes**, **Tags**, admin edits and
  admin deletions. Running `pnpm migrate` and `pnpm seed` against an existing development database adds
  the 22 **Categories** without disturbing existing data.

**Glossary updates (Code Zone, applied during apply).**

- Add **Category**, **Category Index** and **Category Page** to `glossary/business.md`, update **Note**
  to mention **Categories**, and remove `"category"` / `"category page"` from the `Avoid` columns of
  **Tag** and **Tag Page**.
- Add **Category Slug** to `glossary/technical.md`.

**Not in this change**

- Hierarchical or grouped **Categories** (two-level groups or trees).
- Left side menu with tabbed **Categories** and **Tags** filters (planned as the next change).
- Per-**Category** note counts or combined multi-category / category+tag filtering UI.
- Mandatory **Category** assignment on private or published **Notes**.

## Capabilities

### New Capabilities

- `note-categorization`: Admin-curated **Category** taxonomy (CRUD, **Category Slug** derivation and
  live-row uniqueness, **Soft Delete**), attaching/replacing `0..n` live **Categories** on **Notes**,
  filtering note lists and the **Public Feed** by **Category**, the public **Category Index**, and the
  public **Category Page** read.

### Modified Capabilities

- `platform-foundation`: extends `Remove Record` and `Identify Record` to cover **Categories**, and adds
  `Seed Categories` for idempotent seeding of the 22 philosophy **Categories** during platform
  initialization.
- `note-management`: extends `Update Note` so an **Owner** updates **Categories** alongside title, body
  text and **Tags**.
- `note-publication`: extends `Re-moderate Note` so changing a published **Note**'s **Categories**
  returns it to pending (while admin category rename/delete does not), and extends `Read Public Feed` so
  published **Notes** expose their **Categories**.
- `platform-administration`: extends `Administer Notes` so an **Administrator** may replace a **Note**'s
  **Categories**, and extends `Guard Administration` so **Category** create/edit/delete endpoints are
  closed to regular users and visitors.
- `web-client`: extends `Read Public Feed`, `Edit Note` and `Guard Administration`, and adds browser
  behaviour for `Manage Categories`, `Read Category Index` and `Read Category Page`.

## Impact

- **Database & Seed** (`apps/api/prisma`): additive Prisma migration adding `categories` (with a
  hand-written partial unique index on `slug WHERE deleted_at IS NULL`) and `note_categories` join
  table; idempotent philosophy category seed added to `seed.ts`. Existing **Users**, **Notes** and
  **Tags** are preserved.
- **Shared types** (`packages/shared`): `CategoryView`, `CategoryList`, `CategoryWriteRequest`,
  `categories` on `NoteView` and `PublicNoteView`, `categoryIds` on `NoteWriteRequest`, length constants
  and error codes (`INVALID_CATEGORY`, `CATEGORY_TAKEN`).
- **API** (`apps/api`): new `categories` module (`PublicCategoriesController`, `AdminCategoriesController`,
  `CategoriesService`, `CategoriesRepository`, slug derivation); `NotesRepository`, `NotesService`,
  `AdminService` and `PublicationService` updated to attach, filter, project (live categories only) and
  re-moderate on category changes.
- **Web client** (`apps/web`): new `/admin/categories`, `/categories` and `/categories/:slug` routes and
  pages; multi-select category picker on the note editor (and create flow if desired); category badges
  on published notes and note list views; new nav links for **Categories** (public) and admin
  **Categories**.
- **Acceptance Suite**: new scenarios, step definitions and page objects covering API and browser
  behaviour; `truncateAll` updated to include `note_categories` and `categories`.
- **Glossary**: three new business terms, three updated business entries, and one new technical term.

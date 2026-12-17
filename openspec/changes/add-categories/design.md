## Context

The platform currently classifies **Notes** with user-created **Tags** (`tags` + `note_tags`). Any
**Registered User** can invent a new **Tag** on the fly via **Tag Normalization**, and the **Tag Index**
(`GET /api/v1/public/tags`) exposes only **Tags** carried by at least one **Note** on the **Public Feed**
so private labels never leak.

This change adds **Categories**—a small, flat, admin-curated domain taxonomy (expected scale ≤ 40 live
entries, seeded with 22 philosophy **Categories**). Unlike **Tags**, **Categories** are managed solely by
**Administrators**, carry a display name, derived **Category Slug** and optional description, support
**Soft Delete**, and are publicly visible in the **Category Index** even when no published **Note** carries
them yet.

All eight ADRs under `adr/` (0001 through 0008) are accepted and none is superseded; all eight are in force.
This design stays inside every one of them:

- API/SPA pnpm workspace split (ADR-0001)
- httpOnly JWT **Access Token Cookie** and per-request **Auth Guard** revalidation (ADR-0002, ADR-0003)
- **Soft Delete** with explicit `deleted_at IS NULL` filters and live-row partial unique indexes (ADR-0004)
- Moderated publication state machine returning edited published **Notes** to pending (ADR-0005)
- Sanitized markdown rendering (ADR-0006)
- Single **Acceptance Suite** executing extracted Gherkin specs (ADR-0007)
- Verb-first **Group Term** prefixes on requirement headings (ADR-0008)

Diagrams below use plain Mermaid and lightweight C4, matching the previous change's design. Only the
component and dynamic views that change are drawn; the container topology is unchanged.

### Component view - Category management, assignment and public reads

```mermaid
flowchart TB
  visitor([Visitor<br/>no account])
  user([Registered User])
  admin([Administrator])

  subgraph spa[Web SPA container]
    catIndex["Category Index<br/>/categories"]
    catPage["Category Page<br/>/categories/:slug"]
    notePage["Public note page<br/>/public/notes/:id"]
    editor["Note editor<br/>/notes/:id/edit<br/>(Category picker)"]
    adminCats["Admin Categories page<br/>/admin/categories"]
  end

  subgraph api[API container]
    pubCatsCtl["PublicCategoriesController (@Public)<br/>GET /public/categories<br/>GET /public/categories/:slug/notes"]
    pubNotesCtl["PublicNotesController (@Public)<br/>GET /public/notes?category="]
    notesCtl["NotesController (Auth)<br/>GET /notes?category=<br/>POST/PATCH /notes"]
    adminCatsCtl["AdminCategoriesController (ADMIN)<br/>GET/POST/PATCH/DELETE /admin/categories"]
    adminCtl["AdminController (ADMIN)<br/>GET/PATCH /admin/notes"]
    catSvc["CategoriesService &<br/>CategoriesRepository"]
    notesRepo["NotesRepository<br/>publicNoteWhere()"]
  end

  db[(PostgreSQL<br/>categories + note_categories)]

  visitor --> catIndex & catPage & notePage
  user --> editor
  admin --> adminCats

  catIndex --> pubCatsCtl
  catPage --> pubCatsCtl
  notePage --> pubNotesCtl
  editor --> pubCatsCtl & notesCtl
  adminCats --> adminCatsCtl

  pubCatsCtl --> catSvc & notesRepo
  pubNotesCtl --> notesRepo
  notesCtl --> catSvc & notesRepo
  adminCatsCtl --> catSvc
  adminCtl --> catSvc & notesRepo
  catSvc & notesRepo --> db
```

### Dynamic view - Administrator soft-deletes a Category, then recreates the same name

```mermaid
sequenceDiagram
  actor A as Administrator
  participant SPA as Web SPA
  participant API as AdminCategoriesController
  participant DB as PostgreSQL

  A->>SPA: click Delete on "Ethics"
  SPA->>API: DELETE /api/v1/admin/categories/3
  API->>DB: UPDATE categories SET deleted_at = now() WHERE id = 3 AND deleted_at IS NULL
  DB-->>API: 1 row updated (notes & publication_state untouched)
  API-->>SPA: 204 No Content
  SPA-->>A: "Ethics" removed from list

  A->>SPA: create "Ethics" again
  SPA->>API: POST /api/v1/admin/categories { name: "Ethics" }
  API->>DB: INSERT categories (slug = "ethics") -- partial unique index allows reuse
  DB-->>API: new row (id = 23)
  API-->>SPA: 201 Created
```

- **Categories** introduce one new NestJS module (`apps/api/src/categories`) and two database tables
  (`categories`, `note_categories`), without adding a new container or external dependency.
- All public note lists—including the new **Category Page**—continue to share `publicNoteWhere()` in
  `NotesRepository`.
- **Category** reads on `GET /api/v1/public/categories` serve three consumers: the public **Category
  Index**, the authenticated note editor's multi-select picker, and the upcoming side-menu filter UI.
- Assumption: live **Category** count remains small (normally ≤ 40), so unpaginated listing and a direct
  checkbox/chip picker in the editor stay fast and readable.

## Goals / Non-Goals

**Goals:**

- Give **Administrators** full CRUD (create, rename/edit description, **Soft Delete**) over a flat
  **Category** taxonomy via an admin API and `/admin/categories` screen.
- Let **Registered Users** and **Administrators** attach `0..n` existing live **Categories** to **Notes**
  while refusing unknown or soft-deleted **Category** identifiers.
- Keep ADR-0004 (**Soft Delete** + live-row partial unique index on **Category Slug**) and ADR-0005
  (re-moderation on published **Note** edits, without unpublishing **Notes** when an **Administrator**
  renames or deletes a **Category**).
- Expose public **Category Index** (`/categories`), **Category Page** (`/categories/:slug`), linked
  category badges on published **Notes**, and `?category=<slug>` filtering on both the **Public Feed** and
  a user's own note list.
- Idempotently seed 22 curated philosophy **Categories** via `pnpm seed` while keeping all existing
  **Accounts**, **Notes** and **Tags** intact.

**Non-Goals:**

- Hierarchical or grouped **Categories**.
- Left side menu with tabbed **Categories** and **Tags** filters (explicitly deferred to the next change,
  which will build on the APIs introduced here).
- Per-**Category** note counts or multi-category filter combinations.
- Hard-capping live **Categories** at 40 in the database or API.

## Decisions

### D1 - Data model: `categories` with Soft Delete + partial unique index, and explicit `note_categories`

Add two Prisma models:

- `Category` (`categories`): `id` (autoincrement int), `name` (String), `slug` (String), `description`
  (String?, nullable), `deletedAt` (`deleted_at`, DateTime?), `createdAt`, `updatedAt`, `@@index([deletedAt])`.
- `NoteCategory` (`note_categories`): `noteId`, `categoryId`, composite `@@id([noteId, categoryId])`,
  `@@index([categoryId])`, `onDelete: Cascade` on both relations (mirroring `NoteTag`).

A hand-written partial unique index in the Prisma migration SQL enforces live-row slug uniqueness per
ADR-0004:

```sql
CREATE UNIQUE INDEX categories_slug_live_key ON categories (slug) WHERE deleted_at IS NULL;
```

When a **Category** is soft-deleted, its `note_categories` rows are left untouched (avoiding destructive
cascades or race conditions with soft-deleted **Notes**), and `NotesRepository`'s `withRelations` include
filters `categories: { where: { category: { deletedAt: null } }, include: { category: true } }`. Every
read path therefore omits soft-deleted **Categories** automatically while keeping **Notes** and their
**Publication State** untouched.

*Alternative:* deleting `note_categories` rows when soft-deleting a **Category**, or hard-deleting
**Categories**. Rejected because leaving join rows intact and filtering on `deletedAt: null` preserves
reversibility (ADR-0004) and mirrors how **Users** and **Notes** behave across the codebase.

### D2 - Deterministic Category Slug derivation and validation

A pure helper `deriveCategorySlug(rawName)` validates and derives the **Category Slug**:

1. Trim `rawName`. Require length 1..64.
2. Lowercase, replace runs of whitespace with `-`, collapse consecutive `-`, trim leading/trailing `-`.
3. Require the result to be 1..64 characters matching `/^[a-z0-9-]+$/`; otherwise throw `InvalidCategoryError`
   (mapped to HTTP 400 with `ERROR_CODES.INVALID_CATEGORY`).

`description` is optional: when supplied, trim it, require length ≤ 300, and store empty strings as `null`.
Attempting to create or rename a **Category** to a **Category Slug** already held by another live
**Category** returns HTTP 409 with `ERROR_CODES.CATEGORY_TAKEN` (backed both by a service check and by
catching PostgreSQL unique-constraint violation `P2002` on the partial unique index).

*Alternative:* letting **Administrators** type a separate custom slug field. Rejected because deriving the
slug from the display name eliminates slug/name drift, keeps the admin form to two fields (name and
description), and still supports names like `"19th-Century Philosophy"` -> `"19th-century-philosophy"`.

### D3 - API routes follow existing `/public`, `/notes` and `/admin` boundaries

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/v1/public/categories` | `@Public` | Unpaginated **Category Index**: all live **Categories** ordered by `name` asc |
| `GET /api/v1/public/categories/:slug/notes` | `@Public` | **Category Page**: `{ category, items, page, limit, total }` via `publicNoteWhere()`; 404 if slug is not a live **Category** |
| `GET /api/v1/public/notes?category=<slug>` | `@Public` | **Public Feed** filtered by live **Category Slug** (unknown/deleted returns empty page) |
| `GET /api/v1/notes?category=<slug>` | Authenticated | **Owner**'s note list filtered by live **Category Slug** |
| `POST /api/v1/notes` / `PATCH /api/v1/notes/:id` | Authenticated | Accept optional `categoryIds?: number[]`; validate all exist and are live, else 400 `INVALID_CATEGORY` |
| `GET /api/v1/admin/notes?category=<slug>` / `PATCH /api/v1/admin/notes/:id` | `ADMIN` | Same category filter and `categoryIds` replacement rules as owner routes |
| `GET /api/v1/admin/categories` | `ADMIN` | All live **Categories** ordered by `name` asc |
| `POST /api/v1/admin/categories` | `ADMIN` | Create a live **Category** (201) |
| `PATCH /api/v1/admin/categories/:id` | `ADMIN` | Edit name (recomputing slug) and description of a live **Category** (200) |
| `DELETE /api/v1/admin/categories/:id` | `ADMIN` | **Soft Delete** a live **Category** (204) |

`NotesService.applyUpdate` checks whether `categoryIds !== undefined` when determining `contentChanged` so
editing a published **Note**'s **Categories** returns it to `PENDING` (ADR-0005), while omitting
`categoryIds` leaves them untouched. `AdminCategoriesController` is decorated at class level with
`@UseGuards(RolesGuard)` and `@RequireRoles(Role.ADMIN)`, matching `AdminController`.

*Alternative:* returning a bare `Page<PublicNoteView>` from `GET /public/categories/:slug/notes` and
making the SPA look up the **Category** metadata separately from `/public/categories`. Rejected because
returning `{ category, items, page, limit, total }` in one call guarantees the **Category Page** gets the
display name, description and 404 status atomically from the live row.

### D4 - Idempotent philosophy Category seeding in `prisma/seed.ts`

Add `seedCategories(client)` to `apps/api/prisma/seed.ts`, called from `main()` right after
`seedAdministrator()`.

To guarantee idempotency across fresh databases, existing development databases (which already hold
**Accounts**, **Notes** and **Tags** but zero **Categories**), admin renames, and admin soft-deletes:

- `seedCategories` first checks `const existingCount = await client.category.count()` across **all** rows
  (including soft-deleted rows).
- If `existingCount > 0`, it returns immediately without modifying or inserting anything.
- If `existingCount === 0`, it inserts the 22 philosophy **Categories** (6 Western historical periods, 10
  contemporary branches, 6 non-Western traditions) with their display names, derived slugs and concise
  descriptions.

*Alternative:* checking per slug on every seed run. Rejected because if an **Administrator** renames a
seeded **Category** (changing its slug), a per-slug check would re-insert the old slug on the next seed
run. Gating on `count() === 0` (across live and soft-deleted rows) handles both renames and deletions
cleanly while still populating existing development databases that have zero categories today.

### D5 - Web SPA screens, navigation and shared components

| Route | Guard | Screen |
| --- | --- | --- |
| `/categories` | Public | **Category Index**: lists all live **Categories** with descriptions, each linking to `/categories/:slug` |
| `/categories/:slug` | Public | **Category Page**: shows name, description, `PublicNoteList` (or empty-state message), or not-found alert on 404 |
| `/admin/categories` | `RequireAdmin` | **Administrator** CRUD screen: create form, inline edit form per row (name + description), delete button |

Navigation updates in `Layout.tsx`:

- Add `Categories` link (`/categories`) in the public top bar next to `Tags`.
- Add `Categories` link (`/admin/categories`) inside the `nav-admin` span alongside `Moderation`,
  `Accounts` and `All notes`.

Shared UI updates:

- Add `CategoryList` component (mirroring `TagList`, with optional `linked` prop pointing to
  `/categories/:slug`), rendered on `PublicNotePage` and `NoteEditorPage`.
- In `NoteEditorPage`, fetch `api.publicCategories()` and render a direct multi-select checkbox/toggle
  picker of live **Categories** (no creation input); submit `categoryIds` on save.

### D6 - Acceptance Suite placement and database reset

- Update `truncateAll()` in `acceptance-tests/support/database.js` to truncate `note_categories` and
  `categories` alongside existing tables.
- Keep `resetToSeededState()` fast and clean (inserts only `hans.admin`, zero categories) so category
  scenarios control their own exact fixtures.
- `platform-foundation` initialization scenarios invoke `runRealSeed()` against an empty database,
  exercising both `seedAdministrator` and `seedCategories` for real.
- `note-categorization`, `platform-foundation`, `note-management`, `note-publication` and
  `platform-administration` scenarios run in the API profile; `web-client` scenarios run in the browser
  profile (ADR-0007).

## Risks / Trade-offs

- [Renaming a **Category** changes its **Category Slug**, breaking previously bookmarked `/categories/:slug`
  URLs] -> Accepted for this small curated taxonomy; links inside the app are always generated from live
  slugs, and **Notes** link by integer `categoryId` so note associations never break.
- [A future read path joining `note_categories` forgets `category: { deletedAt: null }` and leaks a
  soft-deleted **Category**] -> Mitigated by centralizing the live filter in `NotesRepository`'s shared
  `withRelations` and pinning deleted-category absence in `platform-foundation` and `note-categorization`
  acceptance scenarios.
- [If a future change adds a 23rd default philosophy **Category**, `count() === 0` in `seedCategories` will
  not add it to already-seeded databases] -> Accepted; existing environments are owned by their
  **Administrators**, who can add new **Categories** from `/admin/categories`.
- [Partial unique index `categories_slug_live_key` lives in hand-written migration SQL, not Prisma schema]
  -> Same accepted trade-off as ADR-0004 (`users` partial unique indexes); documented in `schema.prisma`
  header comment and verified by duplicate-slug and delete-then-recreate acceptance scenarios.

## Migration Plan

1. Run `pnpm migrate` — applies the additive migration creating `categories` (with
   `categories_slug_live_key`) and `note_categories`. Existing `users`, `notes`, `tags` and `note_tags`
   rows are untouched.
2. Run `pnpm seed` — skips `hans.admin` (already exists) and inserts the 22 philosophy **Categories** into
   the empty `categories` table while keeping all existing **Notes** and **Tags**.
3. Build and deploy `@notes/shared`, `@notes/api` and `@notes/web` together (shared DTOs add `categories`
   to note responses).
4. Rollback: revert application commits; the additive tables can remain harmlessly or be dropped if no
   category data needs to be kept.

## Open Questions

- None. All eight in-force ADRs (0001–0008) remain valid and no ADR needs supersession.

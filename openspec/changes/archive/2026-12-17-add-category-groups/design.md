## Context

**Categories** currently live in one flat alphabetical list across the **Sidebar Menu**, **Category Index**,
**Note** editor picker, and **Administrator** categories screen. The 22 philosophy **Categories** naturally
fall into three domain axes—**Subjects** (contemporary branches), **Regions** (non-Western philosophical
traditions), and **Periods** (Western historical periods)—and historical periods read best in chronological
order rather than alphabetical order.

All eight ADRs under `adr/` (0001 through 0008) are accepted and in force; none is superseded. This design
stays inside every one of them:

- API/SPA pnpm workspace split (ADR-0001)
- **Soft Delete** and live-row slug uniqueness unchanged (ADR-0004)
- Moderated publication state machine unchanged; moving a **Category** to another **Category Group** does
  not unpublish **Notes** (ADR-0005)
- Single **Acceptance Suite** and verb-first **Group Terms** (ADR-0007, ADR-0008)

Diagrams use plain Mermaid and lightweight C4, matching prior changes.

### Component view - Category grouping data flow

```mermaid
flowchart TB
  admin([Administrator])
  visitor([Visitor / Registered User])

  subgraph spa[Web SPA container]
    groupHelper["groupCategories()<br/>Subjects -> Regions -> Periods<br/>(sortOrder asc, name asc; omits empty)"]
    sidebar["SidebarMenu<br/>Categories tab"]
    catIndex["CategoriesPage<br/>/categories"]
    editor["NoteEditorPage<br/>Category picker"]
    adminCats["AdminCategoriesPage<br/>group column + select"]
  end

  subgraph api[API container]
    adminCtl["AdminCategoriesController<br/>POST/PATCH /admin/categories<br/>(group + sortOrder)"]
    pubCtl["PublicCategoriesController<br/>GET /public/categories"]
    catSvc["CategoriesService &<br/>CategoriesRepository"]
  end

  db[(PostgreSQL<br/>categories.group<br/>categories.sort_order)]

  admin --> adminCats --> adminCtl --> catSvc --> db
  visitor --> sidebar & catIndex & editor
  sidebar & catIndex & editor --> groupHelper
  sidebar & catIndex & editor --> pubCtl --> catSvc
```

- Grouping logic is centralized in one pure helper (`groupCategories`) shared by the **Sidebar Menu**,
  **Category Index**, and **Note** editor picker, so all three screens always agree on group headings,
  section order, and intra-group ordering.
- One additive migration extends `categories` with `group` and `sort_order` and backfills the 22 philosophy
  **Categories** in place without touching **Accounts**, **Notes**, or **Tags**.

## Goals / Non-Goals

**Goals:**

- Store a fixed **Category Group** (`SUBJECTS`, `REGIONS`, `PERIODS`, default `SUBJECTS`) and integer
  `sortOrder` (default `0`) on every **Category**.
- Backfill the 22 existing philosophy **Categories** in the migration SQL and update `seedCategories()` so
  fresh and existing environments share the exact same grouping and chronological period ordering.
- Render grouped **Subjects → Regions → Periods** sections (omitting empty groups) in the **Sidebar Menu**,
  **Category Index**, and **Note** editor picker.
- Let **Administrators** choose and change a **Category**'s **Category Group** on `/admin/categories`.

**Non-Goals:**

- Admin-defined arbitrary groups or separate `CategoryGroup` CRUD tables.
- Drag-and-drop reordering UI in `/admin/categories` (`sortOrder` is supported via API and seed; admin UI
  edits name, group, and description).

## Decisions

### D1 - Prisma enum `CategoryGroup` + `sort_order` column with additive SQL backfill

Extend `apps/api/prisma/schema.prisma`:

```prisma
enum CategoryGroup {
  SUBJECTS
  REGIONS
  PERIODS
}
```

Add two non-null columns with safe defaults on `Category`:
- `group CategoryGroup @default(SUBJECTS)`
- `sortOrder Int @default(0) @map("sort_order")`

In the additive migration SQL (`20261217145000_add_category_groups/migration.sql`):
1. Create `"CategoryGroup"` enum (`'SUBJECTS'`, `'REGIONS'`, `'PERIODS'`).
2. `ALTER TABLE "categories"` to add `"group"` (`DEFAULT 'SUBJECTS'`) and `"sort_order"` (`DEFAULT 0`).
3. Backfill existing philosophy categories by slug (`WHERE "deleted_at" IS NULL`):
   - `REGIONS`: `african-philosophy`, `buddhist-philosophy`, `chinese-philosophy`, `indian-philosophy`,
     `islamic-philosophy`, `japanese-philosophy`.
   - `PERIODS` with chronological `sort_order`: `ancient-philosophy` (1), `medieval-philosophy` (2),
     `renaissance-philosophy` (3), `early-modern-philosophy` (4), `19th-century-philosophy` (5),
     `contemporary-philosophy` (6).
   - Remaining philosophy categories stay in `SUBJECTS` with `sort_order = 0`.

*Alternative:* a separate `category_groups` table. Rejected per design interview—a fixed three-value domain
enum keeps the admin UI focused and avoids extra CRUD complexity for a small curated taxonomy.

### D2 - Shared constants, API validation and ordering

In `packages/shared/src/index.ts`:
- Export `CATEGORY_GROUPS = ['SUBJECTS', 'REGIONS', 'PERIODS'] as const`, `type CategoryGroup`, and
  `CATEGORY_GROUP_LABELS: Record<CategoryGroup, string>` (`Subjects`, `Regions`, `Periods`).
- Add `group: CategoryGroup` and `sortOrder: number` to `CategoryView`, and optional `group?: CategoryGroup`
  and `sortOrder?: number` to `CategoryWriteRequest`.

In `apps/api/src/categories/`:
- Validate `group` against `CATEGORY_GROUPS` and `sortOrder` as a finite integer in `CategoriesService`
  (throwing HTTP 400 `ERROR_CODES.INVALID_CATEGORY` on invalid values).
- Default `group` to `CategoryGroup.SUBJECTS` and `sortOrder` to `0` on creation when omitted.
- Order `CategoriesRepository.listLive()` and `listLiveWithPublicCounts()` by
  `[{ sortOrder: 'asc' }, { name: 'asc' }]` so API responses reflect chronological `sortOrder` before name.
- Include `group` and `sortOrder` in `toCategoryView()` and `note.view.ts` (`mapCategories`).

### D3 - Shared `groupCategories()` helper across Sidebar, Category Index and Note Editor

Add `apps/web/src/lib/category-groups.ts`:

```ts
export function groupCategories<T extends Pick<CategoryView, 'name' | 'group' | 'sortOrder'>>(
  categories: readonly T[],
): Array<{ group: CategoryGroup; label: string; items: T[] }>
```

- Buckets categories into `CATEGORY_GROUPS` order (`SUBJECTS`, `REGIONS`, `PERIODS`), sorts each bucket by
  `a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)`, and omits empty buckets.
- Used identically by:
  - `Sidebar.tsx` (**Categories** tab, `data-testid="sidebar-category-group"` + `data-group={group}`,
    heading `data-testid="sidebar-category-group-heading"`).
  - `CategoriesPage.tsx` (**Category Index**, `data-testid="category-index-group"` + `data-group={group}`).
  - `NoteEditorPage.tsx` (multi-select **Category** picker grouped under section subheadings).
- `AdminCategoriesPage.tsx`: adds a **Group** `<select>` (`admin-category-group` in create form,
  `category-edit-group` in inline edit row) and a **Group** column (`category-row-group`) in the table.

## Risks / Trade-offs

- [If an administrator renamed one of the 22 seeded philosophy categories before this migration, the SQL
  backfill matching by slug will leave it in `SUBJECTS`] -> Low risk; the admin can move it to `Regions` or
  `Periods` in one click from `/admin/categories`.
- [Existing `note-categorization` tests create categories without specifying `group`] -> Defaulting omitted
  `group` to `SUBJECTS` keeps all 172 existing scenarios green without modification.

## Migration Plan

1. Run `prisma migrate deploy` against the local development database (`notes-db`) — adds the enum and
   columns and backfills all 22 live philosophy categories while keeping all 6 users, 113 notes and 108
   tags intact.
2. Build and deploy `@notes/shared`, `@notes/api`, and `@notes/web`.
3. Rollback: revert commits; the additive columns can be dropped if rolling back the schema.

## Open Questions

- None. All eight in-force ADRs (0001–0008) remain valid.

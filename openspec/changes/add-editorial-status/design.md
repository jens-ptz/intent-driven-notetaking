## Context

Every **Note** currently tracks **Publication State** (`PRIVATE`, `PENDING`, `PUBLISHED`) to govern public visibility and moderation (`ADR-0005`), but has no authoring maturity field. **Owners** and **Collaborators** need a clean way to track editorial progress (`Draft`, `In progress`, `In review`, `Needs review`, `Done`) across their Private **Notes** without using ad-hoc tags or accidentally re-triggering moderation on published **Notes**.

### Container & Component Architecture (C4 Component — API & Web Client)

Purpose: design of a cross-cutting field across Prisma, NestJS API, shared contracts, and React SPA. Format: ASCII. Rigor: lightweight C4-inspired.

```text
+---------------------------------------------------------------------------------+
| Container: Web Client (React SPA — apps/web)                                    |
|                                                                                 |
|  +-----------------------+    +----------------------+    +------------------+  |
|  | NoteListPage          |    | NoteDetailPage       |    | NoteEditorPage   |  |
|  | - EditorialStatusFilter|   | - inline status      |    | - status select  |  |
|  |   (All/None/Not done/ |    |   select (EDIT) or   |    |   (default DRAFT |  |
|  |   only + checkboxes)  |    |   badge (READ)       |    |   on new Note)   |  |
|  | - EditorialStatusBadge|    | - BackToNotesLink    |    +--------+---------+  |
|  |   (hidden when DONE)  |    +----------+-----------+             |            |
|  +-----------+-----------+               |                         |            |
|              |                           |                         |            |
|  +-----------+-----------+               |                         |            |
|  | SidebarNotesPanel     |  ?status=...  |                         |            |
|  | (honors ?status= URL) |---------------+-------------------------+            |
|  +-----------+-----------+                                         |            |
+--------------|-----------------------------------------------------|------------+
               | GET /api/v1/notes?status=...                        | POST / PATCH
               v                                                     v
+---------------------------------------------------------------------------------+
| Container: API Server (NestJS — apps/api)                                       |
|                                                                                 |
|  +---------------------------------------------------------------------------+  |
|  | NotesModule (NotesController -> NotesService -> NotesRepository)          |  |
|  | - Create: editorialStatus defaults to DRAFT                               |  |
|  | - Update (requires EDIT right): status-only update keeps PUBLISHED live   |  |
|  | - List: multi-status filter (?status=draft,needs-review | ?status=none)   |  |
|  | - View mappers: included in NoteView, omitted from PublicNoteView         |  |
|  +-------------------------------------+-------------------------------------+  |
+----------------------------------------|----------------------------------------+
                                         | Prisma Client
                                         v
+---------------------------------------------------------------------------------+
| Container: PostgreSQL (notes-db)                                                |
|  Table notes: + editorial_status EditorialStatus NOT NULL DEFAULT 'DRAFT'       |
|               (existing rows backfilled to 'DONE' during migration)             |
+---------------------------------------------------------------------------------+
```

- **Boundary**: **Editorial Status** exists strictly within the authenticated Private **Note** contract (`NoteView`, `/api/v1/notes/*`, `/notes/*`); anonymous Public endpoints (`PublicNoteView`, `/api/v1/public/*`, **Public Feed**) never expose it.
- **Permissions**: Follows `ADR-0010` **Note Access** rights — any **Registered User** with `READ` right sees `editorialStatus`; any user with `EDIT` right (owner or collaborator) can update it.
- **Re-moderation safety**: Follows `ADR-0005` — `NotesService.update` treats only public content fields (`title`, `abstract`, `text`, `tags`, `categories`) as triggering `PUBLISHED -> PENDING`, so changing *only* `editorialStatus` leaves a published **Note** live.
- **Assumption**: Existing **Notes** in production and dev databases represent finished entries and should be backfilled to `DONE`, while all newly created **Notes** start in `DRAFT`.
- **Open questions**: None — scope, permissions, card badge visibility, and filter controls are all resolved.

## Goals / Non-Goals

**Goals:**
- Persist a first-class `EditorialStatus` enum (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, `DONE`) on `notes` with `DONE` backfill for existing rows and `DRAFT` default for new rows.
- Support creating, updating (with `EDIT` right), and multi-status filtering (`?status=...`) via the Notes API without affecting **Publication State** or leaking to public responses.
- Surface non-`Done` editorial badges on Private card previews, show all five statuses (with one-click editing for editors) on `NoteDetailPage`, and include a status selector in `NoteEditorPage`.
- Provide a collapsible multi-checkbox status filter (`All`, `None`, `Not done`, per-row `only`, live counts) in `NoteListPage` synced with URL `?status=...`, `SidebarNotesPanel`, and `BackToNotesLink`.

**Non-Goals:**
- Tag-based todo syntax (`#todo-1..3`, `#todo-YYYY-MM-DD`) or per-user personal tasks on published **Notes**.
- Gating **Publication Requests** on `editorialStatus === 'DONE'` or coupling transitions between **Editorial Status** and **Publication State**.
- Adding an admin-specific editorial status filter on `/admin/notes`.

## Decisions

1. **PostgreSQL enum `EditorialStatus` with two-step migration default (`DONE` backfill -> `DRAFT` default)**
   - *Decision*: Define `enum EditorialStatus { DRAFT IN_PROGRESS IN_REVIEW NEEDS_REVIEW DONE }` in `schema.prisma`, add column `editorial_status` with `NOT NULL DEFAULT 'DONE'`, then immediately `ALTER COLUMN editorial_status SET DEFAULT 'DRAFT'`, plus index `(editorial_status, deleted_at)`.
   - *Rationale*: PostgreSQL 16 applies `ADD COLUMN ... NOT NULL DEFAULT 'DONE'` instantaneously to all existing rows without rewriting the table, and altering the default to `'DRAFT'` guarantees all newly created **Notes** start as `DRAFT`.
   - *Alternative considered*: Encoding statuses as reserved tags (`#status-draft`) -> rejected because tags pollute the tag cloud, allow contradictory states, and trigger re-moderation on published **Notes**.

2. **Status-only edits do not trigger re-moderation (`ADR-0005`)**
   - *Decision*: Keep `contentChanged` in `NotesService.update` scoped strictly to `title`, `abstract`, `text`, `tags`, and `categories`. When a `PATCH /api/v1/notes/:id` sends only `{ editorialStatus }`, `returnsToModeration` evaluates to `false` and a `PUBLISHED` **Note** stays `PUBLISHED`.
   - *Rationale*: Flagging a published **Note** as `NEEDS_REVIEW` or `IN_PROGRESS` while planning improvements is a primary editorial workflow and must not unpublish the live public copy until actual content edits are saved.

3. **URL-synced multi-status filter (`?status=...`) with clean default**
   - *Decision*: Represent active statuses in URLs using lowercase hyphenated slugs (`draft`, `in-progress`, `in-review`, `needs-review`, `done`). Omit `?status` when all 5 statuses are selected (default); use `?status=none` when all checkboxes are unchecked. Both `GET /api/v1/notes?status=...` and client-side filtering in `NoteListPage` / `SidebarNotesPanel` honor this format, and `note-url.ts` preserves `?status=` across note detail and `Back to notes` links.
   - *Rationale*: Omitting the param when all 5 are checked keeps existing `/notes` URLs and existing acceptance tests untouched, while explicit `?status=none` cleanly distinguishes "nothing checked" from "no filter applied".

4. **Card preview vs detail visibility**
   - *Decision*: Build a reusable `EditorialStatusBadge` component with distinct muted/semantic tones per status and an optional `hideWhenDone` prop. `NoteListPage` passes `hideWhenDone` so `Done` cards remain visually quiet while unfinished statuses (`Draft`, `In progress`, `In review`, `Needs review`) stand out. `NoteDetailPage` always displays the status (as an interactive `<select>` for users with `EDIT` right, or a read-only `EditorialStatusBadge` for `READ`-only users).
   - *Rationale*: Matches the confirmed UX requirement while letting editors flip status in one click while reading a **Note**.

5. **In-force ADR review**
   - Reviewed all in-force ADRs (`0001`, `0003`–`0014`; `0002` superseded by `0009`). Aligns with `ADR-0001` (shared contracts in `packages/shared`), `ADR-0004` (live-row index), `ADR-0005` (content-only re-moderation), `ADR-0007` (single **Acceptance Suite**), `ADR-0008` (`<Verb> <Object>` requirement headings), and `ADR-0010` (**Note Access** rights). No durable ADR is contradicted or required.

## Risks / Trade-offs

- **Existing tests creating notes without specifying `editorialStatus`** -> *Mitigation*: Default `DRAFT` on create + default "all 5 statuses checked" on `/notes` ensures all existing API and web scenarios continue seeing newly created notes without changes.
- **Toolbar width on narrow (`320px`) viewports** -> *Mitigation*: `my-notes-toolbar` uses `flex-wrap`, and the compact `Status` dropdown trigger wraps cleanly alongside `Type`, `New note`, and the view switcher; verify zero horizontal overflow in the `web` **Acceptance Suite**.
- **Vite/Rollup + `@notes/shared` CJS boundary** -> *Mitigation*: Use `import type { EditorialStatus }` only in `apps/web/src/` and mirror runtime status constants/slugs in `apps/web/src/lib/editorial-status.ts`.

## Migration Plan

1. Apply Prisma SQL migration (`add_editorial_status`) via `prisma migrate deploy` (backfills existing `notes` rows to `DONE`, sets default to `DRAFT`).
2. Rebuild `packages/shared`, `apps/api`, and `apps/web`.
3. Rollback (if needed): drop the index, drop `editorial_status` column, and drop `"EditorialStatus"` enum type.

## Open Questions

None.

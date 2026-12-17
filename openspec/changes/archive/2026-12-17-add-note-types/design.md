## Context

All eight existing ADRs (ADR-0001 through ADR-0008) remain accepted and in force; none are superseded.

The platform already manages an admin-curated taxonomy (`Category` / `categories`) with derived slugs,
partial unique live-row indexes (`WHERE deleted_at IS NULL`, ADR-0004), idempotent seeding, and a React
admin table. **Note Types** differ from **Categories** in two key domain invariants:

1. **Cardinality:** Every **Note** has **exactly one** **Note Type** (`Note.noteTypeId`, required `NOT NULL`,
   defaulting to `standard`), whereas **Categories** are many-to-many (`0..n : 0..n`).
2. **Immutability once used:** Whereas a **Category** can be renamed or soft-deleted while notes reference
   it, a **Note Type** becomes **locked** against edits and deletion as soon as **any Note** (live or
   soft-deleted) references it, and the built-in `standard` default type is always locked.

No new deployable containers or external dependencies are introduced (C4 Container boundary unchanged per
ADR-0001):

```mermaid
flowchart LR
  SPA["React SPA\n/admin/note-types · NoteEditorPage · PublicFeedPage"] -->|GET /public/note-types\nGET /public/notes?noteType=...| API["NestJS API\nNoteTypesModule + NotesModule + PublicationModule"]
  SPA -->|POST/PATCH/DELETE /admin/note-types\n(AuthGuard + RolesGuard)| API
  API -->|check count(notes where note_type_id)\n409 NOTE_TYPE_IN_USE if > 0 or 'standard'| DB[("PostgreSQL\nnote_types (1) <- notes.note_type_id (0..n)\nON DELETE RESTRICT")]
```

## Goals / Non-Goals

**Goals:**

- Persist administrable **Note Types** in `note_types` with partial unique live-row slug index
  (`WHERE deleted_at IS NULL`) and **Soft Delete** (ADR-0004).
- Seed 13 built-in **Note Types** (`standard`, `person`, `concept`, `quote`, `extract`, `image`, `video`,
  `audio`, `code`, `web-bookmark`, `chart`, `equation`, `diagram`) both in the additive migration (to
  backfill existing notes) and idempotently in `prisma/seed.ts`.
- Enforce mandatory `note_type_id` on `notes` (`ON DELETE RESTRICT`), defaulting to `standard` on creation
  and backfilling all existing **Notes** to `standard`.
- Enforce immutability of any **Note Type** referenced by at least one **Note** (live or soft-deleted) or
  with slug `'standard'` — refusing both `PATCH` and `DELETE` with HTTP `409` (`NOTE_TYPE_IN_USE`).
- Enforce immutability of `Note.noteTypeId` after **Note** creation: set on `POST /api/v1/notes` (defaulting
  to `'standard'`), refused with HTTP `400` on `PATCH /api/v1/notes/:id` and `PATCH /api/v1/admin/notes/:id`
  via `@IsEmpty()` on `UpdateNoteDto` (matching `UpdateProfileDto.roles`).
- Provide `/admin/note-types`, a **Note Type** dropdown on new-note creation (fixed after creation), type
  badges on public views, and `?noteType=<slug>` filtering on the **Public Feed** and owner note list.

**Non-Goals:**

- Custom per-type schemas, file uploads (image/video/audio storage), or specialized renderers (LaTeX,
  Mermaid, chart engines) — deferred to future type-specific changes.
- Reassigning an existing **Note**'s **Note Type** after creation (`noteTypeId` is immutable once created).

## Decisions

### D1. `NoteType` table & `Note.noteTypeId` foreign key (`1 : 0..n`, `RESTRICT`)

- **Choice:** Create `note_types` mirroring `categories` (`id`, `name`, `slug`, `description`, `sort_order`,
  `deleted_at`, `created_at`, `updated_at`) with a hand-written partial unique index:
  ```sql
  CREATE UNIQUE INDEX "note_types_slug_live_key"
    ON "note_types" ("slug") WHERE "deleted_at" IS NULL;
  ```
  Add `note_type_id INT NOT NULL` on `notes` referencing `note_types(id)` with `ON DELETE RESTRICT` and
  composite index `(note_type_id, deleted_at)`.
- **Rationale:** Matches ADR-0004 (soft-deleted unused types release their slug for reuse without ever
  reusing primary-key IDs) while enforcing referential integrity at the database layer.
- **Alternatives considered:**
  - *Postgres `ENUM`*: Rejected because **Note Types** must be administrable at runtime by
    **Administrators**.
  - *Hard delete for unused types*: Rejected to stay strictly coherent with ADR-0004 ("soft delete is the
    only removal semantic").

### D2. Immutability check includes both live and soft-deleted Notes (+ default `standard`)

- **Choice:** Define `isLocked(noteType)` as `noteType.slug === 'standard' || totalNoteCount > 0`, where
  `totalNoteCount` counts **all** `notes` rows with `note_type_id = noteType.id` (without filtering
  `deleted_at IS NULL`).
- **Concurrency safety:** Perform the `PATCH` / `DELETE` check inside a Prisma interactive transaction
  (locking the `note_types` row with `SELECT ... FOR UPDATE` or checking `note.count` atomically inside the
  transaction) so a concurrent note creation using the same type cannot race a delete/rename.
- **Rationale:** Counting soft-deleted notes guarantees that historical/recoverable notes never have their
  type definition silently mutated or orphaned. Protecting `'standard'` guarantees `POST /api/v1/notes`
  without `noteTypeId` always resolves a live default even in a fresh database with zero notes.
- **Error contract:** Return HTTP `409 Conflict` with `{ code: 'NOTE_TYPE_IN_USE', message: ... }`.

### D3. Reuse slug normalization rules (`1..64` chars, `/^[a-z0-9-]+$/`)

- **Choice:** Derive `slug` deterministically from trimmed `name` (1–64 chars → lowercase, whitespace runs
  to `-`, collapse `-`, trim edge `-`, assert `1..64` of `[a-z0-9-]`) and optional `description` (trimmed,
  max 300 chars, blank → `null`), matching `Category` normalization.
- **Rationale:** Keeps all 13 built-in slugs exact (`Standard` → `standard`, `Web Bookmark` →
  `web-bookmark`, etc.) and avoids surprising inconsistencies across admin taxonomy screens.

### D4. Admin vs Public read shapes and UI lock feedback

- **Choice:**
  - `GET /api/v1/public/note-types` returns `NoteTypeList` (`items: NoteTypeView[]` with `noteCount` counting
    only published, non-deleted notes of active owners — matching `/public/categories`).
  - `GET /api/v1/admin/note-types` returns `AdminNoteTypeList` (`items: AdminNoteTypeView[]`) adding
    `totalNoteCount` (live + soft-deleted) and `locked: boolean` (`slug === 'standard' || totalNoteCount > 0`).
  - `/admin/note-types` follows the container-width table layout with row hover/focus/select actions on
    unlocked rows and a clear `Locked` badge (with no Edit/Delete controls) on locked rows.

## Risks / Trade-offs

- **Race condition between using a Note Type and editing/deleting it** → Mitigated by wrapping the
  usage check + update/soft-delete inside a serializable/row-locked transaction (`SELECT id FROM note_types
  WHERE id = $1 FOR UPDATE`) and checking `notes` count before mutating.
- **Migration against non-empty databases** → Mitigated by a 4-step additive SQL migration: (1) create
  `note_types` + partial unique index, (2) insert the 13 built-in rows (`ON CONFLICT DO NOTHING`), (3) add
  nullable `notes.note_type_id` and backfill `UPDATE notes SET note_type_id = (SELECT id FROM note_types
  WHERE slug = 'standard' AND deleted_at IS NULL)`, (4) `ALTER TABLE notes ALTER COLUMN note_type_id SET NOT
  NULL` + add FK (`ON DELETE RESTRICT`) and index.
- **Conflict with `add-note-abstract` if both are applied** → Both migrations are independent additive DDL
  changes on `notes` (`abstract` vs `note_type_id`) and apply cleanly in either order.

## Migration Plan

1. Add `NoteType` model and `noteTypeId` / `noteType` relation on `Note` in `apps/api/prisma/schema.prisma`.
2. Author additive migration `apps/api/prisma/migrations/<timestamp>_add_note_types/migration.sql` creating
   `note_types`, partial unique index `note_types_slug_live_key`, inserting the 13 seeded types, adding
   `notes.note_type_id`, backfilling existing notes to `standard`, and enforcing `NOT NULL` + `RESTRICT` FK.
3. Update `apps/api/prisma/seed.ts` with idempotent `seedNoteTypes(prisma)` (preserving admin edits and
   never resurrecting deleted unused non-default types, while guaranteeing `standard` exists).
4. **Rollback:** Drop FK and `notes.note_type_id`, then drop `note_types` (safe only before production data
   relies on distinct note types).

## Open Questions

None. All decisions are coherent with in-force ADRs 0001–0008 and no existing ADR requires supersession.

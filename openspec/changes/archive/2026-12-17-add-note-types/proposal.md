## Why

Every **Note** currently has the same structural kind, even though a knowledge base holds distinct content
forms such as standard essays, people, concepts, quotes, extracts, media, code snippets, bookmarks, charts,
equations, and diagrams. Introducing administrable **Note Types** gives every **Note** an explicit content
kind, guarantees a safe default (`standard`), and locks any **Note Type** against edits or deletion once
referenced by a **Note** so historical meaning and rendering contracts never silently drift.

## What Changes

**Administrable Note Type entity (`note_types`) with 13 seeded types.**

- Introduce a `NoteType` entity (`note_types`) carrying `id`, `name` (1–64 chars, trimmed), deterministic
  `slug` (`1–64` chars `/^[a-z0-9-]+$/`, unique among **Live Rows** via a partial unique index
  `WHERE deleted_at IS NULL`), optional `description` (max 300 chars), `sortOrder` (integer, default `0`),
  `deletedAt` (**Soft Delete** per ADR-0004), `createdAt`, and `updatedAt`.
- Seed 13 built-in **Note Types** idempotently on initialization (and via backfill in the additive migration):
  1. `Standard` (`standard`, default)
  2. `Person` (`person`)
  3. `Concept` (`concept`)
  4. `Quote` (`quote`)
  5. `Extract` (`extract`)
  6. `Image` (`image`)
  7. `Video` (`video`)
  8. `Audio` (`audio`)
  9. `Code` (`code`)
  10. `Web Bookmark` (`web-bookmark`)
  11. `Chart` (`chart`)
  12. `Equation` (`equation`)
  13. `Diagram` (`diagram`)
- **Administrators** create, edit, and soft-delete **Note Types** through
  `GET/POST/PATCH/DELETE /api/v1/admin/note-types` and the `/admin/note-types` screen.
- **Immutability once used:** Once **any Note** (live or soft-deleted) references a **Note Type**, or for
  the built-in default `standard` **Note Type**, **Administrators** MUST NOT edit or delete that **Note
  Type** (refused with HTTP `409` / `NOTE_TYPE_IN_USE`). Only unused, non-default **Note Types** may be
  edited or soft-deleted (releasing their slug for reuse).

**Mandatory Note Type on every Note (defaulting to `standard`).**

- Add required `noteTypeId` (`note_type_id`, FK → `note_types.id`, `onDelete: Restrict`) on `notes`.
- The additive migration creates `note_types`, inserts the 13 seeded types, backfills all existing **Notes**
  to `standard`, and enforces `NOT NULL` without losing any existing **Account**, **Note**, **Tag**, or
  **Category**.
- Creating a **Note** accepts optional `noteTypeId`; when omitted it defaults to the live `standard` **Note
  Type**. Supplying a non-existent or soft-deleted `noteTypeId` is refused with HTTP `400` /
  `INVALID_NOTE_TYPE`.
- Once a **Note** is created, its `noteTypeId` is **immutable** (just like `ownerId`): attempting to change
  `noteTypeId` via `PATCH /api/v1/notes/:id` or `PATCH /api/v1/admin/notes/:id` is refused with HTTP `400`.

**Public exposure, filtering, and web client UI.**

- Expose `noteType: NoteTypeView` (`id`, `name`, `slug`, `description`, `sortOrder`) on both `NoteView` and
  `PublicNoteView`.
- Expose anonymous `GET /api/v1/public/note-types` (live **Note Types** ordered by `sortOrder` asc, `name`
  asc, with published **Note** `noteCount`) and support optional `?noteType=<slug>` filtering on
  `GET /api/v1/public/notes` and `GET /api/v1/notes`.
- Web client:
  - Add `/admin/note-types` (**Manage note types**) to the **Administrator** header navigation (`Guard
    Administration`), showing each **Note Type**'s name, slug, description, usage count / locked indicator,
    and offering create, edit, and delete controls (disabled/hidden for locked types in use or `standard`).
  - Show a **Note Type** dropdown selector (defaulting to `Standard`) when creating a new **Note**, and
    display the **Note Type** as fixed (read-only) when editing an existing **Note**.
  - Display each **Note**'s **Note Type** badge on public note views (`PublicNotePage` and public listings)
    and allow filtering the **Public Feed** by **Note Type** (`?noteType=<slug>`).

**Glossary and ERD updates (Code Zone, applied during apply).**

- Add **Note Type** to `glossary/business.md` and update the **Note** definition.
- Update `docs/erd.svg` to add `NoteType` (`note_types`) and the `NoteType (1) — Note (0..n)` (`noteTypeId`,
  `RESTRICT`) relationship.

**Not in this change**

- Type-specific custom fields or specialized media/diagram/equation renderers (e.g., LaTeX/KaTeX or Mermaid
  plugins per type) — those can build on **Note Types** in dedicated follow-up changes.

## Capabilities

### New Capabilities

- `note-types`: **Administrator** management of **Note Types** (create, edit/delete only while unused and
  non-default, `409` lock once referenced by any **Note** including soft-deleted ones), anonymous listing of
  live **Note Types** with published counts, and filtering **Notes** by **Note Type**.

### Modified Capabilities

- `platform-foundation`: extends `Remove Record` and `Identify Record` for `NoteType`, and adds `Seed Note
  Types` to guarantee the 13 built-in **Note Types** exist idempotently.
- `note-management`: extends `Create Note` (optional `noteTypeId` defaulting to `standard`, refusing invalid
  types) and `Update Note` (refusing changes to `noteTypeId` after creation).
- `note-publication`: extends `Read Public Feed` (every published **Note** exposes its **Note Type** and
  supports `?noteType=<slug>` filtering).
- `web-client`: extends `Guard Administration` (adding **Manage note types** link & guard) and `Edit Note`
  (**Note Type** selector), and adds `Manage Note Types` (`/admin/note-types`) and public **Note Type**
  badge / filter behaviour.

## Impact

- **Database & Seed** (`apps/api/prisma`): additive migration adding `note_types` table, partial unique index
  `note_types_slug_live_key`, seeding the 13 built-in types, adding `notes.note_type_id` (backfilled to
  `standard`, then `NOT NULL` + `ON DELETE RESTRICT` + index), and updating `seed.ts`.
- **Shared types** (`packages/shared`): `NoteTypeView`, `AdminNoteTypeView` (`noteCount`, `totalNoteCount`,
  `locked`), `NoteTypeList`, `NoteTypeWriteRequest`, `NOTE_TYPE_NAME_MAX_LENGTH = 64`,
  `NOTE_TYPE_DESCRIPTION_MAX_LENGTH = 300`, `DEFAULT_NOTE_TYPE_SLUG = 'standard'`, error codes
  `INVALID_NOTE_TYPE`, `NOTE_TYPE_TAKEN`, `NOTE_TYPE_IN_USE`, plus `noteType` / `noteTypeId` on note views
  and write requests.
- **API** (`apps/api`): new `note-types` module (controller, admin controller, service, repository, DTOs,
  slug normalization), plus integration in `NotesModule` and `PublicationModule`.
- **Web client** (`apps/web`): new `AdminNoteTypesPage` (`/admin/note-types`), admin nav link in `Layout`,
  type selector in `NoteEditorPage`, badge display in `PublicNoteList` / `PublicNotePage`, and feed type
  filter in `PublicFeedPage`.
- **Acceptance Suite** (`acceptance-tests`): new API and browser scenarios covering seeding, admin CRUD,
  immutability lock once used (including by soft-deleted notes), default `standard` assignment, re-moderation
  on type change, filtering, and web UI screens.
- **Docs & Glossary**: `glossary/business.md` and `docs/erd.svg`.

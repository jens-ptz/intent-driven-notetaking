## 1. Schema, Migration, Seed & Shared Contract

- [x] 1.1 Add model `NoteType` (`note_types`) and required `noteTypeId` / `noteType` relation (`onDelete: Restrict`, index `[noteTypeId, deletedAt]`) on `Note` in `apps/api/prisma/schema.prisma`.
- [x] 1.2 Author additive migration `apps/api/prisma/migrations/<timestamp>_add_note_types/migration.sql` creating `note_types` and partial unique index `note_types_slug_live_key` (`WHERE deleted_at IS NULL`), inserting the 13 built-in **Note Types**, adding `notes.note_type_id`, backfilling existing **Notes** to `standard`, and enforcing `NOT NULL` + `ON DELETE RESTRICT` FK.
- [x] 1.3 Add idempotent `seedNoteTypes(prisma)` for the 13 built-in **Note Types** in `apps/api/prisma/seed.ts`, regenerate Prisma client (`prisma generate`), and apply the migration (`prisma migrate deploy`) to the local dev DB (`DB_PORT=5434`).
- [x] 1.4 Export `DEFAULT_NOTE_TYPE_SLUG`, `NOTE_TYPE_NAME_MAX_LENGTH`, `NOTE_TYPE_DESCRIPTION_MAX_LENGTH`, `NoteTypeView`, `AdminNoteTypeView`, `NoteTypeList`, `AdminNoteTypeList`, `NoteTypeWriteRequest`, error codes (`INVALID_NOTE_TYPE`, `NOTE_TYPE_TAKEN`, `NOTE_TYPE_IN_USE`), and `noteType` / `noteTypeId` on note views/requests in `packages/shared/src/index.ts`, then build `@notes/shared`.

## 2. API Module & Note Integration

- [x] 2.1 Implement `apps/api/src/note-types/` (`note-type-slug.ts`, `dto.ts`, `note-types.repository.ts`, `note-types.service.ts`, `note-types.controller.ts`, `admin-note-types.controller.ts`, `note-types.module.ts`) with transactional usage lock (`409 NOTE_TYPE_IN_USE` when `slug === 'standard'` or any live/soft-deleted **Note** references the type), live-row slug uniqueness (`409 NOTE_TYPE_TAKEN`), **Soft Delete** on unused types, and public published `noteCount` aggregation.
- [x] 2.2 Integrate `NoteTypesModule` into `NotesModule` and `PublicationModule`: default `noteTypeId` to live `standard` on create, validate live `noteTypeId` on create (`400 INVALID_NOTE_TYPE`), refuse `noteTypeId` changes on `UpdateNoteDto` (`@IsEmpty()`), include `noteType` in `toNoteView` / `toPublicNoteView`, and support `?noteType=<slug>` filtering on `/notes` and `/public/notes`.

## 3. Web Client UI

- [x] 3.1 Add `note-types` API methods (`publicNoteTypes`, `adminNoteTypes`, `createNoteType`, `updateNoteType`, `deleteNoteType`) and `noteType` query param support in `apps/web/src/api/client.ts`.
- [x] 3.2 Create `apps/web/src/pages/admin/NoteTypesPage.tsx` (`/admin/note-types`) with create form, container-width table showing usage count & lock badge, hover/select Edit & Delete actions on unlocked rows only, wire route in `apps/web/src/App.tsx`, and add **Note types** link to the **Administrator** nav group in `apps/web/src/components/Layout.tsx`.
- [x] 3.3 Support **Note Type** selection (`<select>`, default `Standard`) on new-note creation and fixed read-only display on existing notes in `NoteEditorPage.tsx`, display **Note Type** badges on `PublicNoteList.tsx` and `PublicNotePage.tsx`, and add a **Note Type** filter control on `PublicFeedPage.tsx`.
- [x] 3.4 Verify clean TypeScript builds (`tsc --noEmit`) across `packages/shared`, `apps/api`, and `apps/web`.

## 4. Acceptance Suite, Glossary & ERD

- [x] 4.1 Extract Gherkin from `openspec/changes/add-note-types/specs/` and implement API and browser step definitions in `acceptance-tests/` covering seeding, admin CRUD, usage lock (live + soft-deleted + `standard`), default assignment, `noteTypeId` immutability on update, filtering, `/admin/note-types`, new-note selector / fixed display, and feed badge/filter.
- [x] 4.2 Run `gherkin-lint` and the full **Acceptance Suite** (`cucumber-js` API + web profiles) and verify 100% pass with zero undefined or pending steps.
- [x] 4.3 Add **Note Type** to `glossary/business.md`, update the **Note** definition, and update `docs/erd.svg` with `NoteType` (`note_types`) and the `NoteType (1) — Note (0..n)` relationship.
- [x] 4.4 Run `openspec validate add-note-types --type change --strict` before archive.

## Why

**Notes** currently carry only a title and a full markdown body, leaving no short summary for scannable feed cards or note headers. Adding an optional markdown abstract (at most 140 characters) to the **Note** entity and API establishes the data contract and populates realistic sample abstracts in the local database ahead of the upcoming web UI display change.

## What Changes

**Optional Note abstract on the Note entity and API.**

- Add a nullable `abstract` column (`TEXT`, default `NULL`) to `notes` via an additive Prisma migration so all existing **Notes** remain valid with `abstract: null`.
- Define `ABSTRACT_MAX_LENGTH = 140` in `@notes/shared` and expose `abstract: string | null` on both `NoteView` and `PublicNoteView`, plus optional `abstract?: string | null` on `NoteWriteRequest`.
- Validate `abstract` on **Note** creation and update (`POST /api/v1/notes`, `PATCH /api/v1/notes/:id`, `PATCH /api/v1/admin/notes/:id`):
  - Omitted (`undefined`) defaults to `null` on create and leaves the stored abstract unchanged on update.
  - `null` or a whitespace-only string normalizes to `null` (allowing an **Owner** or **Administrator** to clear an abstract).
  - Non-empty strings are trimmed and must be at most 140 characters (markdown text); longer values are refused with HTTP `400`.
- Treat changing a published **Note**'s normalized `abstract` as a content change under ADR-0005, returning the **Note** to pending **Publication State** and removing it from the **Public Feed** until an **Administrator** approves it again.

**Post-migration local dev database sample abstracts.**

- After applying the migration to the local development database, populate 20 top published philosophy **Notes** (page 1 of the **Public Feed**, IDs 94–113) with real, domain-accurate philosophical markdown abstracts matching the requested length distribution:
  - 4 **Notes** at ~30 characters
  - 6 **Notes** at ~60 characters
  - 6 **Notes** at ~90 characters
  - 4 **Notes** at ~120 characters

**Glossary and ERD updates (Code Zone, applied during apply).**

- Update the **Note** entry in `glossary/business.md` to mention its optional markdown abstract.
- Update `docs/erd.svg` to include `abstract` (`string | null`, nullable markdown, max 140 chars) on `Note`.

**Not in this change**

- Web client UI for editing or rendering the abstract (`NoteEditorPage`, `PublicNoteList` cards, and `PublicNotePage` lead paragraph) — explicitly planned for the next change request.

## Capabilities

### New Capabilities

None. The optional abstract extends existing **Note** lifecycle and publication capabilities.

### Modified Capabilities

- `note-management`: extends `Create Note` and `Update Note` to accept, normalize, validate (max 140 characters), update, and clear an optional markdown abstract.
- `note-publication`: extends `Re-moderate Note` so editing a published **Note**'s abstract returns it to pending, and extends `Read Public Feed` so published **Notes** include their abstract (or `null`) on the **Public Feed** and single public **Note** view.

## Impact

- **Database** (`apps/api/prisma`): additive migration adding nullable `abstract` column to `notes`; updated `schema.prisma`. No existing **Accounts**, **Notes**, **Tags**, or **Categories** are modified by the migration.
- **Shared types** (`packages/shared`): `ABSTRACT_MAX_LENGTH = 140`, `abstract: string | null` on `NoteView` and `PublicNoteView`, `abstract?: string | null` on `NoteWriteRequest`.
- **API** (`apps/api`): `CreateNoteDto` / `UpdateNoteDto`, `NotesService` (normalization, 140-char validation, re-moderation check), `NotesRepository`, and `toNoteView` / `toPublicNoteView`.
- **Acceptance Suite** (`acceptance-tests`): new API scenarios in `note-management` and `note-publication` verifying creation with/without abstract, 140-char boundary enforcement, updating/clearing abstract, public feed exposure, and re-moderation on abstract change.
- **Local Dev Data**: 20 top published philosophy **Notes** populated with realistic markdown abstracts after migration.
- **Docs & Glossary**: `glossary/business.md` (**Note** definition) and `docs/erd.svg`.

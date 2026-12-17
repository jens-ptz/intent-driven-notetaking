## 1. Schema, Migration & Shared Contract

- [x] 1.1 Add `abstract String?` to model `Note` in `apps/api/prisma/schema.prisma` and create additive migration `apps/api/prisma/migrations/<timestamp>_add_note_abstract/migration.sql` (`ALTER TABLE "notes" ADD COLUMN "abstract" TEXT;`).
- [x] 1.2 Regenerate Prisma client (`prisma generate`) and apply the migration (`prisma migrate deploy`) against the local dev database (`DB_PORT=5434`).
- [x] 1.3 Export `ABSTRACT_MAX_LENGTH = 140` in `packages/shared/src/index.ts`, add `abstract: string | null` to `NoteView` and `PublicNoteView`, add `abstract?: string | null` to `NoteWriteRequest`, and rebuild `@notes/shared`.

## 2. API DTOs, Service, Repository & Views

- [x] 2.1 Add optional/nullable `abstract` validation to `CreateNoteDto` and `UpdateNoteDto` in `apps/api/src/notes/dto.ts` (allowing `undefined`, `null`, or `string`; rejecting non-string non-null values).
- [x] 2.2 Implement abstract normalization (trim; blank/whitespace-only → `null`; refuse `> 140` chars with HTTP `400`) and ADR-0005 re-moderation check (`normalizedAbstract !== existing.abstract`) in `apps/api/src/notes/notes.service.ts`, and persist `abstract` in `apps/api/src/notes/notes.repository.ts`.
- [x] 2.3 Include `abstract: note.abstract` in `toNoteView` and `toPublicNoteView` in `apps/api/src/notes/note.view.ts` and verify API + Web TypeScript builds (`tsc --noEmit`).

## 3. Acceptance Suite & Documentation

- [x] 3.1 Extract Gherkin from `openspec/changes/add-note-abstract/specs/` and implement step definitions in `acceptance-tests/step-definitions/note-management.steps.js` and `acceptance-tests/step-definitions/note-publication.steps.js`.
- [x] 3.2 Run the **Acceptance Suite** (`gherkin-lint` + `cucumber-js`) and verify all existing and new scenarios pass with zero undefined or pending steps.
- [x] 3.3 Update the **Note** definition in `glossary/business.md` and add `abstract` (`string | null`, nullable markdown, max 140) to `docs/erd.svg`.

## 4. Local Dev Sample Abstracts & Verification

- [x] 4.1 Populate the 20 top published philosophy **Notes** in the local dev database (`notes-db`, IDs 94–113) with realistic philosophical markdown abstracts: 4 notes at ~30 chars, 6 notes at ~60 chars, 6 notes at ~90 chars, and 4 notes at ~120 chars (every value ≤ 140 chars), and verify lengths and counts via SQL.
- [x] 4.2 Run `openspec validate add-note-abstract --type change --strict` and confirm clean validation before archive.

## Context

All eight existing ADRs (ADR-0001 through ADR-0008) remain accepted and in force; none are superseded.

Currently a **Note** (`notes` table) stores `title` (`1..200` chars) and `text` (unbounded markdown) alongside
its **Tags**, **Categories**, and **Publication State** (`PRIVATE`, `PENDING`, `PUBLISHED`). Both
`NoteView` and `PublicNoteView` return full note text, with no concise summary field. The next change
request will render a short markdown abstract on **Public Feed** cards, **Note** detail headers, and the
**Note** editor. This change introduces the persistent schema, API contract, validation rules, re-moderation
semantics, and 20 realistic sample abstracts on the local dev database.

No new containers or external dependencies are introduced (C4 Container view unchanged per ADR-0001):

```mermaid
flowchart LR
  Client["Web Client / API Caller\n(@notes/shared NoteWriteRequest)"] -->|POST/PATCH notes\nabstract?: string | null| API["NestJS API\nNotesService + ValidationPipe"]
  API -->|normalize & enforce <= 140\nre-moderate if PUBLISHED| DB[("PostgreSQL\nnotes.abstract TEXT NULL")]
  API -->|NoteView / PublicNoteView\nabstract: string | null| Client
```

## Goals / Non-Goals

**Goals:**

- Add an optional, nullable `abstract` column (`TEXT`) to `notes` via an additive Prisma migration that
  preserves every existing **Account**, **Note**, **Tag**, and **Category**.
- Enforce a 140-character maximum (`ABSTRACT_MAX_LENGTH = 140`) on trimmed markdown abstracts across all
  write endpoints (`POST /api/v1/notes`, `PATCH /api/v1/notes/:id`, `PATCH /api/v1/admin/notes/:id`).
- Expose `abstract: string | null` on `NoteView` and `PublicNoteView`.
- Ensure changing a published **Note**'s abstract returns it to `PENDING` **Publication State** (ADR-0005).
- Populate 20 top published philosophy **Notes** in the local development database (IDs 94–113) with realistic
  philosophical markdown abstracts distributed across ~30 (4), ~60 (6), ~90 (6), and ~120 (4) characters.
- Keep `docs/erd.svg` and `glossary/business.md` synchronized with the schema.

**Non-Goals:**

- Web client rendering or editing of `abstract` (`PublicNoteList`, `PublicNotePage`, `NoteEditorPage`) —
  explicitly deferred to the next change request.
- Auto-generating abstracts from `text` when `abstract` is `null`.
- Embedding hardcoded sample row updates into the Prisma migration SQL (which would couple schema migrations
  to dev-only fixture IDs).

## Decisions

### D1. Nullable `TEXT` column + service-level normalization (`null` vs blank)

- **Choice:** Add `abstract String?` (`TEXT NULL`) on Prisma model `Note`, and normalize incoming `abstract`
  values in `NotesService` (matching `Category.description` semantics):
  - `undefined` → `null` on create; no-op on update (preserves existing value).
  - `null` or whitespace-only string → `null` (clears the field on update).
  - Non-empty string → trimmed; if `trimmed.length > 140`, throw `BadRequestException` (HTTP `400`).
- **DTO validation:** Decorate `abstract` in `CreateNoteDto` and `UpdateNoteDto` with `@IsOptional()` and
  `@ValidateIf((_, value) => value !== null)` + `@IsString()` so both `string` and explicit `null` (to clear)
  pass the global `ValidationPipe` (`whitelist: true, forbidNonWhitelisted: true`), while non-string non-null
  values (e.g. numbers/objects) are rejected with `400`.
- **Alternatives considered:**
  - *`VARCHAR(140)` in Postgres*: Works for UTF-16/codepoint limits, but Prisma maps `String?` to `TEXT` across
    the entire codebase (`title`, `description`, `rejectionReason` all enforce max length at the API boundary),
    avoiding inconsistent DB vs JS `.length` semantics and allowing future limit adjustments without DDL locks.
  - *Storing empty string `""` instead of `null`*: Rejected because `null` clearly signals "no abstract" for
    upcoming UI conditional rendering without repeated `.trim()` checks on every consumer.

### D2. Re-moderation on abstract change (ADR-0005 coherence)

- **Choice:** Include `normalizedAbstract !== existing.abstract` in `NotesService.applyUpdate`'s
  `contentChanged` check when `dto.abstract !== undefined`.
- **Rationale:** Because `abstract` is user-authored markdown shown on the **Public Feed** (ADR-0006 applies
  when the web client renders it), changing it on a published **Note** without re-moderation would let an
  **Owner** place unreviewed public copy onto the feed. No-op updates (omitting `abstract` or sending the
  identical normalized value) do not trigger re-moderation.

### D3. Separate schema migration from local dev sample population

- **Choice:** Keep the Prisma migration strictly DDL (`ALTER TABLE "notes" ADD COLUMN "abstract" TEXT;`),
  and populate the 20 top published philosophy **Notes** (page 1 of the **Public Feed**, IDs 94–113) in the
  local dev PostgreSQL database in a post-migration step.
- **Rationale:** Fresh test databases used by the **Acceptance Suite** stay empty and deterministic, while
  the live dev database receives rich, realistic philosophy abstracts immediately for the upcoming card UI
  work.

## Risks / Trade-offs

- **Markdown syntax characters count toward the 140-character limit** → Documented clearly as raw markdown
  character length (`<= 140`), matching standard editor counters (`maxLength={140}`) and avoiding ambiguous
  rendered-text length computation on the server.
- **Unsanitized markdown if rendered carelessly in the future UI** → ADR-0006 remains strictly in force: the
  upcoming web UI change MUST render `abstract` through the existing sanitized `<Markdown>` component (no raw
  HTML).

## Migration Plan

1. Add `abstract String?` to `apps/api/prisma/schema.prisma`.
2. Create additive migration `apps/api/prisma/migrations/<timestamp>_add_note_abstract/migration.sql`:
   ```sql
   ALTER TABLE "notes" ADD COLUMN "abstract" TEXT;
   ```
3. Run `prisma migrate deploy` and `prisma generate` against the local dev database (`DB_PORT=5434`).
4. Populate the 20 top published philosophy **Notes** (IDs 94–113) with real philosophical markdown abstracts
   (4× ~30 chars, 6× ~60 chars, 6× ~90 chars, 4× ~120 chars) and verify character counts (`<= 140`) and
   distribution via SQL.
5. **Rollback:** `ALTER TABLE "notes" DROP COLUMN "abstract";` (non-blocking metadata/column drop; existing
   data in other columns is untouched).

## Open Questions

None. All architectural decisions fit within in-force ADRs (ADR-0001 through ADR-0008), and no existing ADR
needs supersession.

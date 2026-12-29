## 1. Acceptance Tests First (Red Phase)

- [x] 1.1 Add API step definitions in `acceptance-tests/step-definitions/notes.steps.js` for default `DRAFT` status on create, explicit status on create, `EDIT` vs `READ`-only permission enforcement, published note staying published on status-only update, omission from public feed responses, and `?status=...` / `?status=none` filtering, and confirm the new API scenarios fail for the right reason.
- [x] 1.2 Add browser page-object helpers in `acceptance-tests/support/pages/index.js` and step definitions in `acceptance-tests/step-definitions/web-client.steps.js` for non-`Done` card badges (`Done` hidden on cards), always-visible detail status with one-click status updates, editor status selection, and the collapsible status filter (`only`, `Not done`, `None`, `All`), and confirm the new web scenarios fail for the right reason.

## 2. Database Schema, Shared Contracts & Glossary

- [x] 2.1 Add `EditorialStatus` enum (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, `DONE`) and `editorialStatus` field (`@default(DRAFT) @map("editorial_status")`) with `@@index([editorialStatus, deletedAt])` to `apps/api/prisma/schema.prisma`, author the SQL migration that backfills existing rows to `DONE` before setting the column default to `DRAFT`, and regenerate the Prisma client.
- [x] 2.2 Export `EDITORIAL_STATUSES`, `EditorialStatus`, and `EDITORIAL_STATUS_SLUGS` from `packages/shared/src/index.ts`, add `editorialStatus` to `NoteView` and `NoteWriteRequest` (keeping `PublicNoteView` unchanged), and rebuild `@notes/shared`.
- [x] 2.3 Add the **Editorial Status** term to `glossary/business.md` (Code Zone).

## 3. API Implementation (`apps/api`)

- [x] 3.1 Update `apps/api/src/notes/dto.ts` and `apps/api/src/notes/notes.controller.ts` to accept optional `editorialStatus` on `CreateNoteDto` and `UpdateNoteDto`, and optional `status` query string on `ListNotesQuery`.
- [x] 3.2 Update `apps/api/src/notes/notes.service.ts`, `apps/api/src/notes/notes.repository.ts`, and `apps/api/src/notes/note.view.ts` to persist `editorialStatus` (default `DRAFT`), keep status-only updates excluded from `contentChanged` re-moderation (`ADR-0005`), parse and apply multi-status `?status=` (including `none` and `400` on invalid tokens), and map `editorialStatus` on `NoteView` only.

## 4. Web Client Implementation (`apps/web`)

- [x] 4.1 Add `apps/web/src/lib/editorial-status.ts` (status constants, human labels, URL slug parsing/formatting, `All` / `None` / `Not done` helpers) and extend `apps/web/src/lib/note-url.ts` + `apps/web/src/api/client.ts` to preserve optional `status` query parameters across `/notes`, `/notes/:idSlug`, `/notes/:idSlug/edit`, and `BackToNotesLink.tsx`.
- [x] 4.2 Add `apps/web/src/components/EditorialStatusBadge.tsx` (with `hideWhenDone`) and `apps/web/src/components/EditorialStatusFilter.tsx` (collapsible multi-checkbox dropdown with live counts, `All`, `None`, `Not done`, and per-row `only`).
- [x] 4.3 Integrate **Editorial Status** into `apps/web/src/pages/NoteListPage.tsx` (toolbar filter beside `Type`, non-`Done` badges on cards), `apps/web/src/components/Sidebar.tsx` + `apps/web/src/components/SidebarNotesPanel.tsx` (honor active `?status=` filter), `apps/web/src/pages/NoteDetailPage.tsx` (always show status; one-click `<select>` for users with `EDIT` right, read-only badge otherwise), and `apps/web/src/pages/NoteEditorPage.tsx` (status selector beside **Note Type**, defaulting to `Draft` for new **Notes**, included in dirty snapshot).

## 5. Verification

- [x] 5.1 Apply the migration to local `notes-db`, build `packages/shared`, `apps/api`, and `apps/web` cleanly, and run the **Acceptance Suite** (`-p api` and `-p web` with `VITE_FEATURE_CATEGORIES=true`, `DB_PORT=5434`) to verify all new scenarios and zero horizontal overflow on narrow viewports.
- [x] 5.2 Run `openspec validate add-editorial-status --type change` and `extract-gherkin` + `gherkin-lint` with zero errors before archive.

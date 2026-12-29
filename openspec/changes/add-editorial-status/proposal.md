## Why

Authors and collaborators currently only have **Publication State** (`PRIVATE`, `PENDING`, `PUBLISHED`), which tracks public visibility and moderation but gives no way to track how mature a **Note** is during writing and curation. Adding a dedicated **Editorial Status** field on **Notes** with multi-status filtering lets **Owners** and **Collaborators** separate unfinished work (`Draft`, `In progress`, `In review`, `Needs review`) from finished **Notes** (`Done`) without polluting tags or triggering re-moderation on published **Notes**.

## What Changes

- Add an `EditorialStatus` enum (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, `DONE`) and `editorial_status` column on `notes`:
  - Existing **Notes** are backfilled to `DONE` in the database migration.
  - Newly created **Notes** default to `DRAFT` (with optional override at creation time).
- Expose `editorialStatus` on Private `NoteView` responses (`GET /api/v1/notes`, `GET /api/v1/notes/:id`, `POST /api/v1/notes`, `PATCH /api/v1/notes/:id`) for any **Registered User** with `READ` access, allow any user with `EDIT` access to update it, and omit it completely from `PublicNoteView` and all Public endpoints.
- Keep **Editorial Status** strictly independent from **Publication State**: updating *only* `editorialStatus` on a published **Note** MUST NOT unpublish it or return it to `PENDING` moderation, and **Editorial Status** imposes no gate on **Publication Requests**.
- Support multi-status filtering on `GET /api/v1/notes` via comma-separated `?status=...` query parameter (`draft`, `in-progress`, `in-review`, `needs-review`, `done`, or `none`).
- Update the Private web client UI:
  - **Card previews** (`/notes` Cards and List views): display an editorial status badge for `Draft`, `In progress`, `In review`, and `Needs review`, and **omit the badge for `Done`** so unfinished work stands out cleanly.
  - **Note detail page** (`/notes/:idSlug`): display the status for **all** states (including `Done`) with a one-click status selector for users holding `EDIT` right (and a read-only badge for `READ`-only users).
  - **Note editor** (`/notes/new`, `/notes/:idSlug/edit`): add an **Editorial Status** selector alongside **Note Type**, defaulting to `Draft` for new **Notes**.
  - **Collapsible status filter** in the `/notes` toolbar beside `Type`: dropdown with checkboxes for all five statuses, live note counts per status, quick actions (`All`, `None`, `Not done`), and per-row `only` action, synced with URL `?status=...` and shared with the **Sidebar Menu** notes panel and `Back to notes` navigation.

## Capabilities

### New Capabilities

<!-- None: this change extends note-management and web-client. -->

### Modified Capabilities

- `note-management`: Add `Manage Editorial Status` requirement covering the `EditorialStatus` enum (`DRAFT`, `IN_PROGRESS`, `IN_REVIEW`, `NEEDS_REVIEW`, `DONE`), default `DRAFT` on create / `DONE` migration backfill, `EDIT`-gated updates, status-only update exemption from re-moderation, `?status=...` multi-status filtering, and omission from public responses.
- `web-client`: Add `Filter and Update Editorial Status` requirement covering non-`Done` card badges, always-visible detail status with one-click editing for editors, editor status selector, and the collapsible multi-checkbox status filter (`All`, `None`, `Not done`, `only`) synced across URL, `/notes`, and the **Sidebar Menu** notes panel.

## Impact

- `apps/api/prisma/schema.prisma` & `apps/api/prisma/migrations/`: Add `EditorialStatus` enum and `editorial_status` column (backfilling existing rows to `DONE`, then setting column default to `DRAFT`) with index on `(editorial_status, deleted_at)`.
- `packages/shared/src/index.ts`: Export `EDITORIAL_STATUSES`, `EditorialStatus`, `EDITORIAL_STATUS_SLUGS`, and add `editorialStatus` to `NoteView`, `NoteWriteRequest`, and `NoteUpdateRequest` (leaving `PublicNoteView` untouched).
- `apps/api/src/notes/`: Update `dto.ts`, `notes.controller.ts`, `notes.service.ts`, `notes.repository.ts`, and `note.view.ts` to validate, persist, filter, and map `editorialStatus` without counting status-only changes as content changes for re-moderation.
- `apps/web/src/`: Add `EditorialStatusBadge.tsx`, `EditorialStatusFilter.tsx`, and URL/filter helpers in `lib/editorial-status.ts` and `lib/note-url.ts`; integrate into `NoteListPage.tsx`, `NoteDetailPage.tsx`, `NoteEditorPage.tsx`, `Sidebar.tsx`, `SidebarNotesPanel.tsx`, and `BackToNotesLink.tsx`.
- `glossary/business.md`: Add **Editorial Status** definition (Code Zone task).
- `acceptance-tests/`: Add API and browser step definitions and page-object helpers covering all new scenarios in `note-management` and `web-client`.

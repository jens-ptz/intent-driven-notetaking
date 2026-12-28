## Why

**Registered Users** browsing a large collection of **Notes** often want to jump straight back to the **Notes** they recently read without explicitly bookmarking them as **Favorites**. Introducing a personal `recent` pseudo-tag that tracks each user's 20 most recently viewed **Notes** per universe makes recent reading history immediately filterable alongside regular **Tags** and `favorite`.

## What Changes

- **Reserved `recent` pseudo-tag**: Reserve the normalized name `recent` alongside `favorite` in **Tag Normalization** so regular shared **Tags** cannot collide with it in `?tags=...` URLs or the **Sidebar Menu**.
- **Per-user view tracking (`note_views`)**: Add a `note_views (user_id, note_id, viewed_at)` join table in PostgreSQL updated automatically whenever a signed-in **Registered User** reads a **Note** (`GET /api/v1/notes/:id` or `GET /api/v1/public/notes/:id`), without modifying `notes.updated_at` or **Publication State**.
- **Universe-scoped top-20 `recent` filtering & ordering**:
  - In **Private** (`GET /api/v1/notes`), `recent` filters to the user's 20 most recently viewed live accessible **Notes** (owned or shared), ordered newest-viewed first.
  - In **Public** (`GET /api/v1/public/notes`), `recent` filters to the signed-in reader's 20 most recently viewed live published **Notes** (any **Owner**), ordered newest-viewed first; anonymous visitors see no notes.
  - Combining `recent` with regular **Tags** or `favorite` (e.g. `?tags=recent,kant` or `?tags=recent,favorite`) intersects with that universe's top-20 recently viewed **Notes** using AND semantics while preserving newest-viewed ordering.
  - Expose `isRecent` and `lastViewedAt` on `NoteView` / `PublicNoteView`, and `recentCount` (`0..20`) for signed-in readers on `GET /api/v1/public/tags`.
- **Pinned `recent` pseudo-tag in the Sidebar Menu**: Pin `recent` directly below `favorite` at the top of the **Sidebar Menu** Tags pane for signed-in users in both **Public** and **Private** universes (with count `0..20`, hidden from anonymous visitors), without adding a `recent` tag badge to **Note** cards or detail footers.

## Capabilities

### New Capabilities

### Modified Capabilities

- `note-tagging`: Reserve `recent` in **Tag Normalization**, record per-user **Note** views on read without altering **Publication State**, and support `recent` as a per-user top-20 pseudo-tag ordered newest-viewed first in `GET /notes` and `GET /public/notes`.
- `web-client`: Pin the `recent` pseudo-tag directly under `favorite` in the **Sidebar Menu** for signed-in users across **Public** and **Private** universes (hidden from anonymous visitors) and order `recent`-filtered lists newest-viewed first.

## Impact

- **Database & API (`apps/api`, `packages/shared`)**: Prisma migration adding `note_views`, adding `'recent'` to `RESERVED_TAG_NAMES`, recording views in `NotesService.read` and `PublicationService.readPublic`, top-20 `recent` query & sorting support in `NotesRepository` / `NotesService` / `PublicationService`, `recentCount` in `PublicTagsController`, and shared DTO fields (`RECENT_PSEUDO_TAG`, `RECENT_NOTES_LIMIT = 20`, `isRecent`, `lastViewedAt`, `recentCount`).
- **Web client (`apps/web`)**: Update `tag-selection.ts`, `SidebarTagPanel.tsx`, `SidebarNotesPanel.tsx`, `NoteListPage.tsx`, and invalidate `['my-notes']` / `['public-feed']` / `['tags']` when a **Note** view is recorded.
- **Glossary (`glossary/business.md`)**: Document **Recent** (or **Recent View**) during implementation (Code Zone).
- **Acceptance Suite (`acceptance-tests`)**: API and browser scenarios covering reserved `recent` tag refusal, view recording without re-moderation, 20-note cap & newest-viewed ordering, per-user isolation, combining `recent` with regular **Tags** and `favorite`, anonymous hiding, and the pinned `recent` sidebar entry.

## Context

Following the same per-user pseudo-tag pattern established by `favorite` (`note_favorites`), `recent` tracks each **Registered User**'s recently opened **Notes** without modifying `notes.updated_at` or triggering re-moderation (`ADR-0005`). Unlike **Favorites**, which are toggled explicitly, `recent` is populated automatically on read and capped at the 20 most recently viewed live **Notes** per universe, ordered newest-viewed first.

### Prior Architectural Decisions Checked
In-force ADRs in `adr/`: `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008`, `0009` (supersedes `0002`), `0010`, `0011`, `0012`, `0013`, `0014`.
- `note_views` follows the same composite-key join-table pattern as `note_favorites`, `note_tags`, `note_categories`, `note_assets`, and `note_access`, while all queries explicitly filter live **Notes** and live **Accounts** (`deleted_at IS NULL`, `ADR-0004`) and re-validate sessions per request (`ADR-0003`).
- Recording a view never touches `notes.updated_at` or `notes.publication_state` (`ADR-0005`), and Private reads reuse `NoteAccess` (`ADR-0010`) while Public reads reuse `publicNoteWhere()`.
- No in-force ADR is violated or superseded.

## Goals / Non-Goals

**Goals:**
- Reserve `recent` in **Tag Normalization** (`RESERVED_TAG_NAMES = new Set(['favorite', 'recent'])`) so regular **Tags** cannot collide with it.
- Persist per-user note view timestamps in PostgreSQL (`note_views(user_id, note_id, viewed_at)`).
- Automatically upsert `note_views(user_id, note_id, viewed_at = NOW())` when a signed-in **Registered User** reads a **Note** (`GET /api/v1/notes/:id` or `GET /api/v1/public/notes/:id`).
- Scope the 20-note cap (`RECENT_NOTES_LIMIT = 20`) per universe:
  - Private `GET /api/v1/notes`: user's top 20 most recently viewed live accessible **Notes**.
  - Public `GET /api/v1/public/notes`: reader's top 20 most recently viewed live published **Notes** (empty for anonymous visitors).
- Intersect `recent` with any other requested **Tags** (including `favorite`) using AND semantics within that universe's top-20 set, ordering results newest-viewed first whenever `recent` is active.
- Expose `isRecent?: boolean` and `lastViewedAt?: string | null` on `NoteView` / `PublicNoteView`, plus `recentCount?: number` (`0..20`) for signed-in readers on `GET /api/v1/public/tags`.
- Pin `recent` directly below `favorite` in `SidebarTagPanel.tsx` for signed-in users in both **Public** and **Private** universes (hidden from anonymous visitors) without rendering a `recent` badge on **Note** cards or detail footers.

**Non-Goals:**
- Tracking views for anonymous visitors (no `localStorage` fallback).
- Adding an **Administrator** global view-history screen (views stay strictly personal).
- Adding a manual "clear history" or "remove from recent" button (can be added in a future change if needed).

## Architecture (C4 Component Sketch)

*Diagram scope: lightweight C4-inspired Component view across `apps/web`, `apps/api`, and PostgreSQL (ASCII format). Assumption: existing `@OptionalSession()` cookie auth and `note_favorites` join-table conventions remain unchanged.*

```text
+-----------------------------------------------------------------------------+
|                        Web SPA Container (apps/web)                         |
|                                                                             |
|  [PublicNotePage / NoteDetailPage]                                          |
|     |-- GET /api/v1/public/notes/:id or /api/v1/notes/:id (records view)    |
|     +-- invalidates ['my-notes'], ['public-feed'], ['tags'] on read         |
|                                                                             |
|  [SidebarTagPanel / SidebarNotesPanel / NoteListPage]                       |
|     |-- Pinned "favorite" then "recent" rows (signed-in, Public & Private)  |
|     |-- filterNotesByTags evaluates "recent" via note.isRecent === true     |
|     +-- sorts by lastViewedAt DESC when "recent" is selected                |
+------------------------------------+----------------------------------------+
                                     | HTTPS / Cookie (Access Token Cookie)
                                     v
+-----------------------------------------------------------------------------+
|                         API Container (apps/api)                            |
|                                                                             |
|  [NotesController / Service]       [PublicController / PublicationService]  |
|   - GET /notes/:id -> recordView    - GET /public/notes/:id -> recordView   |
|   - GET /notes?tags=recent,...      - GET /public/notes?tags=recent,...     |
|   - computes Private top-20 set     - computes Public top-20 set            |
|                                                                             |
|  [PublicTagsController / TagsService]    [TagNormalization]                 |
|   - GET /public/tags -> recentCount       - Rejects "favorite" & "recent"   |
+------------------------------------+----------------------------------------+
                                     | Prisma
                                     v
+-----------------------------------------------------------------------------+
|                      PostgreSQL (notes-db)                                  |
|    notes <---- note_views (user_id, note_id, viewed_at) ----> users         |
+-----------------------------------------------------------------------------+
```

- **`TagNormalization` (`apps/api/src/tags/tag-normalization.ts`)**: Reads `RESERVED_TAG_NAMES` from `@notes/shared` (now containing `'favorite'` and `'recent'`) and refuses both with `InvalidTagError` (`400`).
- **`NotesRepository`**: Adds `recordView(userId, noteId)` (upsert setting `viewedAt = new Date()`), `findRecentAccessibleViews(userId, limit = 20)`, and `findRecentPublicViews(userId, limit = 20)` returning ordered `{ noteId, viewedAt }[]` scoped to live readable / live published **Notes** respectively.
- **`NotesService` & `PublicationService`**:
  - On `read` / `readPublic` (when `viewerUserId !== undefined`), call `recordView(viewerUserId, note.id)` before returning.
  - On `listAccessible` / `feed`, fetch the user's top-20 universe view map (`Map<number, Date>`), split `'recent'` from regular **Tags** alongside `'favorite'`, restrict `id: { in: [...top20Map.keys()] }` when `recentOnly` is true, sort matching results by `viewedAt DESC` when `recentOnly` is true, and populate `isRecent` + `lastViewedAt` on every returned view.
- **`PublicTagsController` / `TagsService`**: Include `recentCount: Math.min(top20PublicCount, 20)` alongside `favoriteCount` for signed-in readers (omitted for anonymous visitors).
- **Web SPA (`SidebarTagPanel`, `SidebarNotesPanel`, `NoteListPage`, `tag-selection.ts`)**:
  - `SidebarTagPanel` pins `favorite` and then `recent` (with a muted clock icon, separated from regular **Tags** by a subtle divider) for signed-in users only.
  - `filterNotesByTags` handles `'recent'` via `note.isRecent === true`, and when `'recent'` is selected in Private (`NoteListPage` and `SidebarNotesPanel`), sorts the visible notes by `lastViewedAt` descending (Public already arrives sorted newest-viewed first from the API; `SidebarNotesPanel` preserves API order when `recent` is selected in Public).

## Decisions

### 1. Dedicated `note_views` table with `(user_id, note_id)` PK and `viewed_at` timestamp
- **Choice:** Store one row per `(user_id, note_id)` with `viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` and an index on `(user_id, viewed_at DESC)`. Upsert `viewed_at = NOW()` on each read.
- **Rationale:** Bounded growth (at most one row per distinct `(user, note)` pair), instant re-ranking when an older **Note** is viewed again, and fast `ORDER BY viewed_at DESC LIMIT 20` index scans per user. Keeping older rows past 20 means if a top-20 **Note** is deleted or unpublished, the 21st most recently viewed live **Note** naturally backfills without losing history.
- **Alternative considered:** Hard-pruning rows past 20 on every write — rejected because a user's Public and Private top-20 sets differ and pruning globally could drop a user's Private history after reading 20 Public notes.

### 2. Compute universe-scoped top 20 first, then intersect with other selected Tags
- **Choice:** Fetch the user's top-20 live viewed note IDs for the active universe (`limit = 20`) first, then apply regular **Tag** / `favorite` filters within that set (AND semantics).
- **Rationale:** Matches Option A from design alignment: `recent` behaves as a predictable pseudo-tag marking those exact 20 **Notes**, so combining `recent` + `kant` shows which of your 20 most recently viewed **Notes** carry `kant`.

### 3. Record views automatically on `GET /notes/:id` and `GET /public/notes/:id`
- **Choice:** Upsert `note_views` inside `NotesService.read` and `PublicationService.readPublic` (when `viewerUserId` is present).
- **Rationale:** Zero extra client network calls; opening a **Note** in view mode or in the editor both read the **Note** and record the view. Calling `queryClient.invalidateQueries` for `['my-notes']`, `['public-feed']`, and `['tags']` when the detail query resolves keeps sidebar `recent` counts fresh in real time.

### 4. Pin `recent` directly below `favorite` in the Sidebar Menu; omit badge from cards
- **Choice:** Render both pseudo-tags (`favorite`, then `recent`) in a pinned top section of `SidebarTagPanel` for signed-in users, with a single divider beneath the pinned pseudo-tag group. Do not add a `recent` badge to `TagList` on cards or note footers.
- **Rationale:** Keeps personal pseudo-tags grouped cleanly at the top of the sidebar while avoiding noisy "recent" chips on every card the user opens.

## Risks / Trade-offs

- **[Invalidating `['my-notes']` / `['public-feed']` on detail read could trigger extra background refetches]** -> Only trigger invalidation once per opened `noteId` (inside a `useEffect` keyed on `data?.id` when signed in), avoiding refetch loops.
- **[Same-millisecond reads in rapid automated tests]** -> Use monotonic/current timestamps (`new Date()`) and secondary tie-breaker `noteId DESC` if two `viewed_at` values match to the millisecond; tests reading notes sequentially over HTTP naturally get distinct PostgreSQL timestamps.

## Migration Plan

1. Add Prisma model `NoteView` (`note_views`) and SQL migration `add_note_views` (additive, non-breaking).
2. Deploy shared types, API changes, and Web UI together.
3. Rollback: revert code and drop `note_views` table (no existing tables altered).

## Open Questions

None — storage (`note_views` for signed-in users), universe-scoped top-20 intersection semantics, automatic view tracking on read, and sidebar-only placement below `favorite` are all resolved.

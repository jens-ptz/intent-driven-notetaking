## Context

**Tags** are shared global reference records (`tags` / `note_tags`) attached to a **Note** by its **Owner** or a **Collaborator**; editing **Tags** modifies the **Note** and sends a published **Note** back to the **Moderation Queue** (`ADR-0005`). A personal bookmark such as `favorite` cannot be modeled as a regular shared **Tag** because:
1. One **Registered User**'s favorites must remain private from other regular users (and must not leak onto another user's view).
2. A **Registered User** must be able to favorite another **Owner**'s published **Note** on the **Public Feed** without holding `EDIT` rights.
3. Favoriting a published **Note** must never alter `notes.updated_at` or trigger re-moderation.
4. **Administrators** need a global view across every **Account**'s favorites without polluting their own personal `favorite` filter.

### Prior Architectural Decisions Checked
In-force ADRs in `adr/`: `0001`, `0003`, `0004`, `0005`, `0006`, `0007`, `0008`, `0009` (supersedes `0002`), `0010`, `0011`, `0012`, `0013`, `0014`.
- `note_favorites` follows the same composite-key join-table pattern as `note_tags`, `note_categories`, `note_assets`, and `note_access`, while all queries explicitly filter live **Notes** and live **Accounts** (`deleted_at IS NULL`, `ADR-0004`) and re-validate sessions on every request (`ADR-0003`).
- Favoriting does not touch `notes.publication_state` (`ADR-0005`), and read authorization reuses `NoteAccess` (`ADR-0010`) plus public-feed visibility rules.
- No in-force ADR is violated or superseded.

## Goals / Non-Goals

**Goals:**
- Reserve the normalized name `favorite` (`RESERVED_TAGS = new Set(['favorite'])`) so regular **Tags** cannot collide with the pseudo-tag.
- Persist per-user favorites in PostgreSQL (`note_favorites(user_id, note_id, created_at)`).
- Let any signed-in **Registered User** idempotently mark (`PUT /notes/:id/favorite`) or unmark (`DELETE /notes/:id/favorite`) any live **Note** they are allowed to read (owned, shared via **Note Access**, or published on the **Public Feed**).
- Expose `isFavorite: boolean` on `NoteView` and `PublicNoteView` (via existing `@OptionalSession()` + `@Reader()` on public routes, always `false` for anonymous visitors).
- Support `favorite` inside `tag` / `tags` filters on `GET /notes` (personal favorited accessible **Notes**) and `GET /public/notes` (personal favorited published **Notes**; empty when anonymous), combinable with regular **Tags** via AND semantics.
- Display a red/outline heart button on **Note** cards and detail views for signed-in users, pin `favorite` at the top of the **Sidebar Menu** Tags pane in both **Public** and **Private** universes, and add **Admin → Favorites** (`/admin/favorites`, `GET /admin/favorites`) for **Administrators**.

**Non-Goals:**
- Changing the **Tag Index** (`/tags`) to expose personal pseudo-tags to anonymous visitors.
- Adding a `#recent` pseudo-tag or arbitrary user-defined private tag collections (future changes).
- Showing favorite counts publicly to other users or exposing who favorited a **Note** to non-**Administrators**.

## Architecture (C4 Component Sketch)

*Diagram scope: lightweight C4-inspired Component view across `apps/web`, `apps/api`, and PostgreSQL (ASCII format). Assumption: single PostgreSQL instance and existing `@OptionalSession()` cookie auth remain unchanged.*

```text
+-----------------------------------------------------------------------------+
|                        Web SPA Container (apps/web)                         |
|                                                                             |
|  [NoteCardList / PublicNotePage / NoteDetailPage]                           |
|     |-- FavoriteHeartButton (signed-in only; red filled vs outline)         |
|     +-- PUT / DELETE /api/v1/notes/:id/favorite                             |
|                                                                             |
|  [SidebarTagPanel & SidebarNotesPanel]                                      |
|     |-- Pinned "favorite" pseudo-tag row (signed-in, Public & Private)      |
|     +-- Navigates to /public/notes?tags=favorite[,...] or /notes?tags=...   |
|                                                                             |
|  [AdminFavoritesPage (/admin/favorites)]                                    |
|     +-- GET /api/v1/admin/favorites?userName=...                            |
+------------------------------------+----------------------------------------+
                                     | HTTPS / Cookie (Access Token Cookie)
                                     v
+-----------------------------------------------------------------------------+
|                         API Container (apps/api)                            |
|                                                                             |
|  [NotesController]               [PublicController] (@OptionalSession)      |
|   - PUT/DELETE :id/favorite       - GET /public/notes?tags=favorite,...     |
|   - GET /notes?tags=favorite,...  - GET /public/notes/:id (isFavorite)      |
|   - GET /notes/:id (isFavorite)                                             |
|            |                               |                                |
|            v                               v                                |
|  [NotesService & Favorites]      [TagNormalization]                         |
|   - Can-read check (NoteAccess    - Rejects reserved tag name "favorite"    |
|     OR published & live owner)                                              |
|   - Splits "favorite" from real  [AdminController (@Roles(ADMIN))]          |
|     tags before querying          - GET /admin/favorites?userName=...       |
+------------------------------------+----------------------------------------+
                                     | Prisma
                                     v
+-----------------------------------------------------------------------------+
|                      PostgreSQL (notes-db)                                  |
|   notes <---- note_favorites (user_id, note_id, created_at) ----> users     |
+-----------------------------------------------------------------------------+
```

- **TagNormalization (`apps/api/src/tags/tag-normalization.ts`)**: Rejects `favorite` with `InvalidTagError` (`400`) when creating or updating regular **Tags** on a **Note**.
- **PublicController (`apps/api/src/publication/public.controller.ts`)**: Switches from `@Public()` to `@OptionalSession()` with `@Reader()` so anonymous visitors work identically while signed-in readers get accurate `isFavorite` flags and personal `tags=favorite` filtering.
- **NotesController / NotesService**: Adds `PUT /notes/:id/favorite` and `DELETE /notes/:id/favorite` checking read permission (live **Note** where user has `NoteAccess` OR `publicationState === PUBLISHED` with live, unbanned **Owner**), plus `favorite` pseudo-tag handling in `listAccessible` and `listPublic`.
- **AdminController / AdminService**: Adds `GET /admin/favorites` returning every live favorite (`note.deletedAt IS NULL` and `user.deletedAt IS NULL` and owner `deletedAt IS NULL`), ordered newest first, with optional `userName` filter.
- **Web SPA (`FavoriteHeartButton`, `SidebarTagPanel`, `AdminFavoritesPage`)**: Heart toggle stops card click propagation, updates React Query caches (`['my-notes']`, `['public-feed']`, `['note', id]`, `['public-note', id]`, `['favorite-count']`), and `SidebarTagPanel` pins `favorite` above real **Tags** whenever signed in.

## Decisions

### 1. Dedicated `note_favorites` join table instead of overloading `note_tags`
- **Choice:** Store favorites in `note_favorites (user_id INT, note_id INT, created_at TIMESTAMP, PRIMARY KEY (user_id, note_id))` with foreign keys to `users(id)` and `notes(id)` (`ON DELETE CASCADE`) and an index on `(note_id)` and `(created_at DESC)`.
- **Rationale:** Guarantees strict per-user isolation, allows favoriting another **Owner**'s published **Note**, never mutates `notes.updated_at` or `publication_state`, and keeps the shared `tags` table and public **Tag Index** clean.
- **Alternative considered:** Adding a `user_id` nullable column to `note_tags` — rejected because it mixes global shared taxonomy with per-user bookmarks and complicates every existing tag query and unique constraint.

### 2. Reserve `favorite` in `normalizeTag`
- **Choice:** Define `RESERVED_TAG_NAMES = new Set(['favorite'])` in `packages/shared` (or `apps/api/src/tags/tag-normalization.ts`) and throw `InvalidTagError` when a **Note** create/update payload tries to attach `favorite` as a normal **Tag**.
- **Rationale:** Prevents ambiguity in `?tags=favorite` URLs and sidebar filters without introducing special syntax characters that break `[a-z0-9-]` validation.
- **Alternative considered:** Using a prefix like `@favorite` or `:favorite` — rejected because the user asked for the clean `favorite` pseudo-tag integrated naturally into `?tags=favorite,...` and the tag list.

### 3. Use existing `@OptionalSession()` on public note routes
- **Choice:** Decorate `GET /public/notes` and `GET /public/notes/:id` with `@OptionalSession()` and inject `@Reader() reader?: AccountContext`.
- **Rationale:** Already implemented and battle-tested in `apps/api/src/auth/optional-session.decorator.ts` (for `add-assets-in-notes`); ensures banned/expired accounts degrade gracefully to anonymous visitors (`isFavorite: false`, `tags=favorite` returns `[]`) per `ADR-0003`.
- **Alternative considered:** Creating separate `/authenticated/public/notes` endpoints — rejected as unnecessary route duplication.

### 4. Heart button always visible on cards (even when compact card details are collapsed)
- **Choice:** Place `FavoriteHeartButton` in the card header (beside the `⋮` actions button / note badges) and in the header of `PublicNotePage` and `NoteDetailPage`, visible only when signed in, calling `event.stopPropagation()` on click so it never opens the **Note**. When `isFavorite` is true, render the heart filled red (`text-red-500 fill-red-500`) and show a distinct `favorite` chip/indicator; when false, render an outline heart.
- **Rationale:** Matches user expectations ("press the heart, it becomes red and the tag is added; when the note has a favorite tag, the heart is red") and keeps one-click favoriting accessible even with compact card details (`reveal-note-card-details`).

### 5. Dedicated **Admin → Favorites** screen (`/admin/favorites`)
- **Choice:** Add `GET /api/v1/admin/favorites` (guarded by `@Roles(Role.ADMIN)`) and a new **Favorites** admin nav button leading to `/admin/favorites`, listing every live favorite (`Note`, `Owner`, `State`, `Favorited by`, `Date`) with a user filter dropdown/input, while keeping the sidebar `favorite` pseudo-tag strictly personal for everyone including **Administrators**.
- **Rationale:** Avoids confusing an **Administrator**'s own personal bookmarks with platform-wide user favorites and represents the many-to-many `(user, note)` favorites cleanly in a table.

## Risks / Trade-offs

- **[An existing `tags` row named `favorite` in a dev DB]** -> Migration checks/deletes or renames no user data silently; verify `tags` has no existing `favorite` row (currently 0 rows in dev DB) and enforce reservation at write time.
- **[Client-side filtering in `NoteListPage` / `SidebarNotesPanel` vs server-side `favorite` filter]** -> Update `filterNotesByTags` in `apps/web/src/lib/tag-selection.ts` to understand `'favorite'` via `note.isFavorite === true` alongside regular `note.tags` AND checks, so Private filtering, Sidebar Notes, and co-occurring tag counts all work identically in real time without extra round-trips.
- **[Public sidebar `favorite` count for signed-in users]** -> Either include `favoriteCount` in `GET /public/tags` when `@OptionalSession()` has a signed-in reader (zero extra requests!) or fetch `api.publicFeed({ tags: ['favorite'] })`. Returning optional `favoriteCount` from `GET /public/tags` (when signed in, omitted when anonymous) is single-request, clean, and respects co-occurring tag filtering when `favorite` is selected.

## Migration Plan

1. Add Prisma model `NoteFavorite` and migration `add_note_favorites` creating `note_favorites` table and indexes (additive, non-breaking).
2. Deploy shared types, API endpoints, and Web UI together.
3. Rollback: revert code and drop `note_favorites` table (no existing tables altered).

## Open Questions

None — all three design branches (canonical reserved name `favorite`, Public + Private scope for any readable Note, and dedicated Admin Favorites view) are resolved.

## Why

**Registered Users** currently have no lightweight, personal way to bookmark **Notes** they want to revisit without altering a **Note**'s shared **Tags** (which affects all readers and triggers re-moderation on published **Notes**). Introducing a personal `favorite` pseudo-tag toggled with a heart button gives every **Registered User** private bookmarking across both **Public** and **Private** universes while letting **Administrators** inspect all favorites platform-wide.

## What Changes

- **Reserved `favorite` pseudo-tag**: Reserve the normalized name `favorite` in **Tag Normalization** so regular shared **Tags** cannot collide with it in `?tags=...` filters or the **Sidebar Menu**.
- **Per-user favorites storage and API**: Add a `note_favorites` join table (`(user_id, note_id)`) and authenticated toggle endpoints (`PUT /notes/:id/favorite`, `DELETE /notes/:id/favorite`) allowing a **Registered User** to favorite or unfavorite any live **Note** they can read (their own **Notes**, shared **Notes**, and published **Notes** on the **Public Feed**) without modifying the **Note** or triggering re-moderation.
- **Session-aware filtering and `isFavorite` flag**: Include `isFavorite` on **Note** responses (using optional session detection on public endpoints) and support `favorite` inside `tag` / `tags` filters on `GET /notes` (favorited accessible **Notes**) and `GET /public/notes` (favorited published **Notes**, returning empty for anonymous visitors), combinable with regular **Tags** using AND semantics.
- **Heart toggle & pinned sidebar `favorite` pseudo-tag**: Show a heart toggle button on **Note** cards and **Note** detail views for signed-in **Registered Users** (filled red when favorited, outline when not), and pin `favorite` at the top of the **Sidebar Menu** Tags pane in both **Public** and **Private** universes (hidden from anonymous visitors).
- **Administrator global favorites view**: Add `GET /admin/favorites` (filterable by user name) and an **Admin → Favorites** screen (`/admin/favorites`) so **Administrators** can inspect all live favorites across every **Account** while keeping their own `favorite` pseudo-tag personal.

## Capabilities

### New Capabilities

### Modified Capabilities

- `note-tagging`: Reserve `favorite` in **Tag Normalization**, add personal favorite toggling for any readable live **Note**, and support `favorite` as a per-user pseudo-tag in `GET /notes` and `GET /public/notes` tag filters.
- `platform-administration`: Allow an **Administrator** to list all live favorites across all live **Accounts** and **Notes**, optionally filtered by favoriting user.
- `web-client`: Add heart toggle controls on **Note** cards and detail views, pin the `favorite` pseudo-tag in the **Sidebar Menu** for signed-in users across **Public** and **Private** universes, and add the **Admin → Favorites** screen at `/admin/favorites`.

## Impact

- **Database & API (`apps/api`, `packages/shared`)**: Prisma migration adding `note_favorites`, reserved-name check in `tag-normalization.ts`, favorite endpoints and query filtering in `notes` and `publication`, `@OptionalSession()` on public note endpoints, `GET /admin/favorites` in `admin`, and shared DTO types (`isFavorite`, `AdminFavoriteView`, `AdminFavoriteList`).
- **Web client (`apps/web`)**: Heart toggle component on `NoteCardList`, `PublicNotePage`, and `NoteDetailPage`; pinned `favorite` entry in `SidebarTagPanel` and `SidebarNotesPanel` / `NoteListPage` / `PublicFeedPage`; `Favorites` nav link and `/admin/favorites` page in `Layout.tsx`, `App.tsx`, and `pages/admin/FavoritesPage.tsx`.
- **Glossary (`glossary/business.md`)**: Document **Favorite** during implementation (Code Zone).
- **Acceptance Suite (`acceptance-tests`)**: API and browser scenarios covering reservation, per-user favorite isolation, non-re-moderation of published **Notes**, heart UI state, combined `?tags=favorite,...` filtering across universes, and `/admin/favorites` admin access and guards.
